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
//import JSON = Mocha.reporters.JSON;
import fs from "fs-extra";

/**
 * This is the main programmatic entry point for the project.
 * Method documentation is in IInsightFacade
 *
 */

interface InsightDatabase {
	info: InsightDataset;
	data: any;
}



export default class InsightFacade implements IInsightFacade {
	private datasets: Map<string, InsightDatabase>; // string is the id

	// @ts-ignore
	constructor() {
		this.datasets = new Map();
		// @ts-ignore
		this.loadDatasets();
		// const fs = require('fs-extra');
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
		// TODO: Remove this once you implement the methods!
		// throw new Error(`InsightFacadeImpl::removeDataset() is unimplemented! - id=${id};`);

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
			if (!fs.pathExistsSync(folder)) {
				throw new NotFoundError(`Not find this dataset on disk`);
			} else {
				fs.unlinkSync(folder);
			}
			// fs.writeFileSync(`./data/${id}.json`, JSON.stringify(dataset));
		} catch (err) {
			throw new InsightError(`Failed to remove dataset to disk: ${err}`);
		}
		return id;
	}

	public async performQuery(query: unknown): Promise<InsightResult[]> {
		// TODO: Remove this once you implement the methods!

		//throw new Error(`InsightFacadeImpl::performQuery() is unimplemented! - query=${query};`);
		if (!this.validQuey(query)) {
			throw new InsightError("Not Valid Query");
		}
		throw new Error(`InsightFacadeImpl::performQuery() is unimplemented! - query=${query};`);
	}

	public async listDatasets(): Promise<InsightDataset[]> {
		return Array.from(this.datasets.values()).map((database) => database.info);
	}

	private loadDatasets(): void {
		const folder = "./data";
		if (!fs.pathExistsSync(folder)) return;
		const files = fs.readJSONSync(folder);
		for (const file of files) {
			if (file.endsWith(".json")) {
				try {
					const data = JSON.parse(fs.readJsonSync("./data/" + file));
					this.datasets.set(data.id, data);
				} catch (err) {
					throw new InsightError(`Failed to load dataset from disk: ${err}`);
				}
			}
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
			fs.ensureDirSync(folder);
			fs.writeJsonSync(`./data/${id}.json`, JSON.stringify(dataset));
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

	private validQuey(query: any):boolean {
		if (query === null) return false;
		if (!("WHERE" in query) || !("OPTIONS" in query)) return false;
		//if (!validWhere(query)) return false;
		//if (!validOPtions(query)) return false;
		return false;
	}
}
