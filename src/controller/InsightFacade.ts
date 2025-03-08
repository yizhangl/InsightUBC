import {
	IInsightFacade,
	InsightDataset,
	InsightDatasetKind,
	InsightError,
	InsightResult,
	NotFoundError,
} from "./IInsightFacade";
// import * as fs from "node:fs";
import fs from "fs-extra";
import { KeyUtil } from "../util/KeyUtil";
import { SectionDatasetService } from "../service/SectionDatasetService";
import { QueryService } from "../service/QueryService";
import { RoomDatasetService } from "../service/RoomDatasetService";

/**
 * This is the main programmatic entry point for the project.
 * Method documentation is in IInsightFacade
 *
 */

export interface InsightDatabase {
	info: InsightDataset;
	data: any;
}

export default class InsightFacade implements IInsightFacade {
	private datasets: Map<string, InsightDatabase>; // string is the id
	public static RESULT_LIMIT = 5000;
	private sectionDatasetService = new SectionDatasetService();
	private roomDatasetService = new RoomDatasetService();
	private queryService = new QueryService();

	constructor() {
		this.datasets = new Map();
		this.loadDatasets().catch((err) => {
			throw new InsightError(`Failed to load datasets from disk: ${err}`);
		});
	}

	public async addDataset(id: string, content: string, kind: InsightDatasetKind): Promise<string[]> {
		// if id is invalid, throw error

		if (!id.match(/^[^_]+$/) || id.trim().length === 0) throw new InsightError(`Invalid id: ${id}`);
		if (this.datasets.has(id)) throw new InsightError(`Duplicate id: ${id}`);
		// if kind is invalid, throw error
		if (kind !== InsightDatasetKind.Sections && kind !== InsightDatasetKind.Rooms)
			throw new InsightError(`Invalid kind: ${kind}`);

		// parse files
		let extractedData: any[] = [];
		try {
			if (kind === InsightDatasetKind.Sections) {
				extractedData = await this.sectionDatasetService.extractSections(content);
				/*if (!extractedData.every((section) => KeyUtil.isValidSection(section))) {
					throw new InsightError("Dataset contains invalid sections");
				}*/
			} else if (kind === InsightDatasetKind.Rooms) {
				extractedData = await this.roomDatasetService.extractRooms(content);
				if (!extractedData.every((section) => KeyUtil.isValidRoom(section))) {
					throw new InsightError("Dataset contains invalid rooms");
				}
				//console.log("Extracted Data:", extractedData);
				// if (!extractedData.every((room) => KeyUtil.isValidRoom(room))) {
				// 	throw new InsightError("Dataset contains invalid rooms");
				// }
			}

			if (extractedData.length === 0) {
				throw new InsightError(`Invalid dataset: ${id}`);
			}

			const datasetInfo: InsightDataset = { id, kind, numRows: extractedData.length };
			// add dataset to memory
			this.datasets.set(id, { info: datasetInfo, data: extractedData });
			// add dataset to disk
			await this.sectionDatasetService.saveDatasetToDisk(id, { info: datasetInfo, data: extractedData });
			return Array.from(this.datasets.keys());
		} catch (err) {
			// console.error(`Failed to parse dataset: ${err}`);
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
		return new Promise((resolve, reject) => {
			try {
				// Step 1: Check if query is valid
				const id: string = this.queryService.validQuery(query);
				const data = this.datasets.get(id);

				// Step 2: Perform query
				if (!data) {
					throw new InsightError("Dataset not found");
				}
				// Step 3: Return result
				const result = this.queryService.performQueryHelper(query, data);
				resolve(result);
			} catch (err) {
				reject(err);
			}
		});
	}

	public async listDatasets(): Promise<InsightDataset[]> {
		//return Array.from(this.datasets.values()).map((database) => database.info);
		return Array.from(this.datasets.values()).map((dataset) => ({
			id: dataset.info.id,
			kind: dataset.info.kind,
			numRows: dataset.info.numRows,
		}));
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
					this.datasets.set(result.id, result.data);
				});
		} catch (err) {
			throw new InsightError(`Failed to read data directory: ${err}`);
		}
	}
}
