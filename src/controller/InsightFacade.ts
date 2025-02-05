import {
	IInsightFacade,
	InsightDataset,
	InsightDatasetKind,
	InsightError,
	InsightResult,
	NotFoundError,
} from "./IInsightFacade";
// import * as fs from "node:fs";
import JSZip from "jszip";
import fs from "fs-extra";
import { KeyUtil } from "../util/KeyUtil";

/**
 * This is the main programmatic entry point for the project.
 * Method documentation is in IInsightFacade
 *
 */
// create a global const variable
export class Constants {
	public static readonly DATASETID = "sections";
}

interface InsightDatabase {
	info: InsightDataset;
	data: any;
}

export default class InsightFacade implements IInsightFacade {
	private datasets: Map<string, InsightDatabase>; // string is the id

	constructor() {
		this.datasets = new Map();
		this.loadDatasets().catch((err) => {
			throw new InsightError(`Failed to load datasets from disk: ${err}`);
		});
	}

	public async addDataset(id: string, content: string, kind: InsightDatasetKind): Promise<string[]> {
		// if id is invalid, throw error
		if (!id.match(/^[^_]+$/) || id.trim().length === 0) {
			throw new InsightError(`Invalid id: ${id}`);
		}
		if (this.datasets.has(id)) {
			throw new InsightError(`Duplicate id: ${id}`);
		}
		// if kind is invalid, throw error
		if (kind !== InsightDatasetKind.Sections) {
			throw new InsightError(`Invalid kind: ${kind}`);
		}

		// parse files
		let sections: any[] = [];
		try {
			sections = await this.extractSections(content);
			if (!sections.every((section) => this.isValidSection(section))) {
				throw new InsightError("Dataset contains invalid sections");
			}
			if (sections.length === 0) {
				throw new InsightError(`Invalid dataset: ${id}`);
			}

			const datasetInfo: InsightDataset = { id, kind, numRows: sections.length };
			// add dataset to memory
			this.datasets.set(id, { info: datasetInfo, data: sections });
			// add dataset to disk
			await this.saveDatasetToDisk(id, { info: datasetInfo, data: sections });

			return Array.from(this.datasets.keys());
		} catch (err) {
			throw new InsightError(`Failed to parse dataset: ${err}`);
		}
	}

	public async removeDataset(id: string): Promise<string> {
		// check if dataset with valid id
		if (!id.match(/^[^_]+$/) || id.trim().length === 0) {
			throw new InsightError(`Invalid id: ${id}`);
		}

		// check if dataset exist
		if (!this.datasets.has(id)) {
			throw new NotFoundError(`Dataset with id: ${id} not exist in memory`);
		}

		const folder = `./data/${id}.json`;

		try {
			this.datasets.delete(id);
			if (!(await fs.pathExists(folder))) {
				throw new NotFoundError(`Not find this dataset on disk`);
			} else {
				await fs.unlink(folder);
			}
		} catch (err) {
			throw new InsightError(`Failed to remove dataset to disk: ${err}`);
		}
		return id;
	}

	/*
	Incorrectly formatted query → InsightError
	Dataset not added (in memory or on disk) → InsightError
	Query references multiple datasets → InsightError
	Result exceeds size limit → ResultTooLargeError
	*/
	public async performQuery(query: unknown): Promise<InsightResult[]> {
		// Step 1: Check if query is valid
		if (!this.validQuery(query)) {
			throw new InsightError("Not Valid Query");
		}
		// Step 2: Perform query
		const data = this.datasets.get(Constants.DATASETID);
		if (!data) {
			throw new InsightError("Dataset not found");
		}
		try {
			// Step 3: Return result
			return this.performQueryHelper(query, data);
		} catch (err) {
			throw new InsightError(`Failed to perform query: ${err}`);
		}
	}

	public async listDatasets(): Promise<InsightDataset[]> {
		return Array.from(this.datasets.values()).map((database) => database.info);
	}

	private async loadDatasets(): Promise<void> {
		const folder = "./data";
		if (!(await fs.pathExists(folder))) return;

		try {
			const files = await fs.readdir(folder); // Get all files in the directory
			const jsonFiles = files.filter((file) => file.endsWith(".json"));

			// Create an array of promises for reading all JSON files concurrently
			const readPromises = jsonFiles.map(async (file) => {
				try {
					const data = await fs.readJson(`${folder}/${file}`);
					return { id: data.id, data }; // Wrap with metadata for later processing
				} catch (err) {
					throw new InsightError(`Failed to load dataset from disk: ${err}`);
				}
			});

			const results = await Promise.all(readPromises);

			// Add successfully loaded datasets to this.datasets
			results
				.filter((result) => result !== null)
				.forEach((result) => {
					if (result) {
						this.datasets.set(result.id, result.data);
					}
				});
		} catch (err) {
			throw new InsightError(`Failed to read data directory: ${err}`);
		}
	}

	private async extractSections(content: string): Promise<any[]> {
		const zipFile = await JSZip.loadAsync(content, { base64: true });
		const txtFiles = Object.keys(zipFile.files);

		const sectionPromises = txtFiles.map(async (file) => {
			//if (!file.endsWith(".txt")) return [];
			if (!txtFiles.some((singlefile) => singlefile.startsWith("courses/"))) {
				// console.warn('invalid dir path');
				throw new InsightError(`File "${file}" is in wrong dir`);
			}
			const fileContent = await zipFile.files[file].async("string");
			//const jsonData = JSON.parse(fileContent);

			if (!this.isJsonFormat(fileContent)) {
				// console.warn('skipping non-json or incorrect formatted file: ${file}');
				return [];
			}

			try {
				const jsonData = JSON.parse(fileContent);
				if (jsonData.result && Array.isArray(jsonData.result)) {
					return jsonData.result;
				}
			} catch (_err) {
				// console.error(`failed to parse file "${file}": ${err}`);
				return [];
			}
		});

		// Wait for all promises to resolve
		const sections = await Promise.all(sectionPromises);
		return sections.flat(); // flatten the array
	}

	private async saveDatasetToDisk(id: string, dataset: InsightDatabase): Promise<void> {
		const folder = "./data";
		try {
			await fs.ensureDir(folder);
			await fs.writeJson(`./data/${id}.json`, JSON.stringify(dataset));
		} catch (err) {
			throw new InsightError(`Failed to save dataset to disk: ${err}`);
		}
	}

	private isJsonFormat(fileContent: string): boolean {
		if (!fileContent.trim()) return false;
		try {
			JSON.parse(fileContent);
			return true;
		} catch {
			return false;
		}
	}

	private isValidSection(section: any): boolean {
		const sectionRequiredFields = [
			"id",
			"Course",
			"Title",
			"Professor",
			"Subject",
			"Year",
			"Avg",
			"Pass",
			"Fail",
			"Audit",
		];
		return sectionRequiredFields.every((field) => field in section);
	}

	private validQuery(query: any): boolean {
		if (query === null) return false;
		if (!("WHERE" in query) || !("OPTIONS" in query)) return false;
		if (!this.validWhere(query)) return false;
		if (!this.validOptions(query)) return false;
		return false;
	}

	private validWhere(query: any): boolean {
		// TODO: validate WHERE. OMG, it's soooooo complicated
		return true;
	}

	private validOptions(query: any): boolean {
		if (!("COLUMNS" in query.OPTIONS) || query.OPTIONS.COLUMNS.length === 0) return false;
		if (!this.validateColumns(query.OPTIONS.COLUMNS)) return false;
		if ("ORDER" in query.OPTIONS && typeof query.OPTIONS.ORDER === "string")
			return this.validateOrder(query.OPTIONS.ORDER, query.OPTIONS.COLUMNS);
		return true;
	}

	private validateColumns(columns: string[]): boolean {
		// check if all keys are valid
		return columns
			.map((key) => {
				return KeyUtil.isKey(key);
			})
			.every((k) => k);
	}

	private validateOrder(order: string, columns: string[]): boolean {
		if (!columns.includes(order)) return false; // order key must be in columns
		return true;
	}

	private performQueryHelper(query: any, data: InsightDatabase): InsightResult[] {
		// TODO: perform query helper
		return [];
	}
}
