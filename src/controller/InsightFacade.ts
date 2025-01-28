import {
	IInsightFacade,
	InsightDataset,
	InsightDatasetKind,
	InsightError,
	InsightResult,
	NotFoundError,
} from "./IInsightFacade";
import * as fs from "node:fs";
import JSZip from "jszip";
//import JSON = Mocha.reporters.JSON;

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

	constructor() {
		this.datasets = new Map();
		this.loadDatasets();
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
			this.saveDatasetToDisk(id, { info: datasetInfo, data: sections });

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

		// check if dataset exist in memory
		if (!this.datasets.has(id)) {
			throw new NotFoundError(`Dataset with id: ${id} not exist in memory`);
		}
		// delete in memory
		this.datasets.delete(id);

		// check if dataset exist in disk, if so delete it
		const folder = `./data/${id}.json`;
		try {
			if (!fs.existsSync(folder)) {
				throw new NotFoundError(`Not find this dataset on disk`);
			} else {
				fs.unlinkSync(folder);
			}
		} catch (err) {
			throw new InsightError(`Failed to remove dataset to disk: ${err}`);
		}
		return id;
	}

	public async performQuery(query: unknown): Promise<InsightResult[]> {
		// TODO: Remove this once you implement the methods!
		if (!query) {
			false;
		}
		throw new Error(`InsightFacadeImpl::performQuery() is unimplemented! - query=${query};`);
	}

	public async listDatasets(): Promise<InsightDataset[]> {
		return Array.from(this.datasets.values()).map((database) => database.info);
	}

	private loadDatasets(): void {
		const folder = "./data";
		if (!fs.existsSync(folder)) return;

		const files = fs.readdirSync(folder);
		for (const file of files) {
			if (file.endsWith(".json")) {
				try {
					const data = JSON.parse(fs.readFileSync("./data/" + file, "utf-8"));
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

	private saveDatasetToDisk(id: string, dataset: InsightDatabase): void {
		const folder = "./data";
		try {
			if (!fs.existsSync(folder)) {
				fs.mkdirSync(folder);
			}
			fs.writeFileSync(`./data/${id}.json`, JSON.stringify(dataset));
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
}
