import {
	IInsightFacade,
	InsightDataset,
	InsightDatasetKind,
	InsightError,
	InsightResult,
	NotFoundError,
	ResultTooLargeError,
} from "./IInsightFacade";
// import * as fs from "node:fs";
import JSZip from "jszip";
import fs from "fs-extra";
import { KeyUtil } from "../util/KeyUtil";
import { QueryFilterUtil } from "../util/QueryFilterUtil";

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
	private static RESULT_LIMIT = 5000;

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
		return new Promise((resolve, reject) => {
			try {
				// Step 1: Check if query is valid
				const id: string = this.validQuery(query);
				const data = this.datasets.get(id);
				// Step 2: Perform query

				if (!data) {
					throw new InsightError("Dataset not found");
				}

				// Step 3: Return result
				const result = this.performQueryHelper(query, data);
				resolve(result);
			} catch (err) {
				reject(err);
			}
		});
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
					/*if (result) {
						this.datasets.set(result.id, result.data);
					}*/
					this.datasets.set(result.id, result.data);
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

	private validQuery(query: any): string {
		/*if (query === null || typeof query !== "object") return false;
		if (!("WHERE" in query) || !("OPTIONS" in query)) return false;
		if (Object.keys(query).length !== 2) return false;*/
		if (!query || typeof query !== "object" || !query.WHERE || !query.OPTIONS) {
			throw new InsightError("Query is invalid");
		}
		if (Object.keys(query).length !== 2) throw new InsightError("Query is invalid");

		const ids = new Set<string>();

		this.validWhere(query.WHERE, ids);
		this.validIds(ids);
		this.validOptions(query, ids);
		this.validIds(ids);
		return Array.from(ids.values())[0];
	}

	private validIds(ids: Set<string>): void {
		if (ids.size > 1) {
			throw new InsightError("Query contains multiple datasets");
		}
	}

	private validWhere(where: any, ids: Set<string>): void {
		if (where === null || typeof where !== "object" || where instanceof Array)
			throw new InsightError("WHERE is invalid");
		const keys = Object.keys(where);
		if (keys.length > 1) throw new InsightError("More than one key in WHERE");
		if (keys.length === 0) return;

		this.validFilter(where, ids); // TODO: where or where[keys[0]]
	}

	private validFilter(where: any, ids: Set<string>): void {
		const keys1 = Object.keys(where);
		if (keys1.length > 1) throw new InsightError("More than one key in WHERE");
		if (!QueryFilterUtil.isFilterKey(keys1[0])) throw new InsightError("Invalid filter key");

		if ("AND" in where || "OR" in where) {
			if (!Array.isArray(where.AND || where.OR)) throw new InsightError("AND/OR is invalid");
			if ((where.AND || where.OR).length < 2) throw new InsightError("Less than 2 queries in AND/OR");
			(where.AND || where.OR).map((q: any) => this.validWhere(q, ids));
		}

		if ("NOT" in where) {
			if (where.NOT === null || typeof where.NOT !== "object" || Object.keys(where.NOT).length !== 1)
				throw new InsightError("NOT is invalid");
			this.validWhere(where.NOT, ids);
		}

		QueryFilterUtil.validMComparator(where, ids);

		QueryFilterUtil.validIS(where, ids);
	}

	private validOptions(query: any, ids: Set<string>): void {
		if (!("COLUMNS" in query.OPTIONS) || Object.keys(query.OPTIONS).length === 0)
			throw new InsightError("OPTIONS is invalid");
		if (!("ORDER" in query.OPTIONS) && Object.keys(query.OPTIONS).length !== 1)
			throw new InsightError("OPTIONS is invalid");
		if ("ORDER" in query.OPTIONS && Object.keys(query.OPTIONS).length !== 2)
			throw new InsightError("OPTIONS is invalid");
		this.validateColumns(query.OPTIONS.COLUMNS, ids);
		if ("ORDER" in query.OPTIONS) {
			if (typeof query.OPTIONS.ORDER === "string") {
				this.validateOrder(query.OPTIONS.ORDER, query.OPTIONS.COLUMNS, ids);
			}
			throw new InsightError("OPTIONS is invalid");
		}
	}

	private validateColumns(columns: string[], ids: Set<string>): void {
		// check if all keys are valid
		// return columns
		// 	.map((key) => {
		// 		if (typeof key !== "string") return false;
		// 		return KeyUtil.isKey(key);
		// 	})
		// 	.every((k) => k);
		const result = columns
			.map((key) => {
				if (typeof key !== "string") return false;
				return KeyUtil.isKey(key, ids);
			})
			.every((k) => {
				return k;
			});

		if (!result) {
			throw new InsightError("OPTIONS is invalid");
		}
	}

	private validateOrder(order: string, columns: string[], ids: Set<string>): void {
		if (!columns.includes(order)) throw new InsightError("OPTIONS is invalid"); // order key must be in columns
		const parts = order.split("_");
		if (parts.length !== 2) throw new InsightError("OPTIONS is invalid"); // order key must be in format key_name
		ids.add(parts[0]);
	}

	private performQueryHelper(query: any, data: any): InsightResult[] {
		// TODO: perform query helper
		const filterWhereData = this.filterData(data.data, query.WHERE);
		const filterOptionsData = this.getFilteredDataOptions(filterWhereData, query.OPTIONS);

		if (filterOptionsData.length > InsightFacade.RESULT_LIMIT) {
			throw new ResultTooLargeError("Too many results");
		}
		return filterOptionsData;
	}

	private filterData(data: any[], where: any): any[] {
		if (Object.keys(where).length === 0) return data;
		/*if (!where) return data;*/

		if ("AND" in where) {
			/*const resultSet: any[][] = where.AND.map((q: any) => this.filterData(data, q));
			return QueryFilterUtil.intersect(resultSet);*/
			return QueryFilterUtil.intersect(where.AND.map((q: any) => this.filterData(data, q)));
		}

		if ("OR" in where) {
			/*const resultSet: any[][] = where.OR.map((q: any) => this.filterData(data, q));
			return QueryFilterUtil.union(resultSet);*/
			return QueryFilterUtil.union(where.OR.map((q: any) => this.filterData(data, q)));
		}

		if ("GT" in where || "LT" in where || "EQ" in where) {
			const MCOMPARATOR = where.GT || where.LT || where.EQ;
			const key = Object.keys(MCOMPARATOR)[0];
			const value = MCOMPARATOR[key];
			const field = KeyUtil.convertKey(key);

			/*if ("GT" in where) return data.filter((item) => item[field] > value);
			if ("LT" in where) return data.filter((item) => item[field] < value);
			if ("EQ" in where) return data.filter((item) => item[field] === value);

			throw new InsightError("MComparison error!");*/

			if (typeof value !== "number") {
				throw new InsightError("Comparison value must be a number");
			}
			return data.filter((item) =>
				where.GT ? item[field] > value : where.LT ? item[field] < value : item[field] === value
			);
		}

		if ("IS" in where) {
			// TODO: check later
			const SCOMPARISON = where.IS;
			const key = Object.keys(SCOMPARISON)[0];
			const value = SCOMPARISON[key];
			const regex = new RegExp(`^${value.replace(/\*/g, ".*")}$`, "i");
			//const regex = new RegExp("^" + value.replace(/\*/g, ".*") + "$");

			// if (!item.hasOwnProperty(key)) return false;
			return data.filter((item) => regex.test(item[KeyUtil.convertKey(key)]));
		}

		if ("NOT" in where) {
			const exclude = this.filterData(data, where.NOT);
			return QueryFilterUtil.exclude(data, exclude);
		}

		throw new InsightError("Invalid filter in WHERE!");
	}

	/*private getFilteredDataOptions(filterWhereData: any[], options: any): InsightResult[] {
		const val: string[] = options.COLUMNS; // list of columns
		const col = filterWhereData.map((d) => Object.fromEntries(val.map((k) => [k, d[KeyUtil.convertKey(k)]])));

		if ("ORDER" in options) {
			const order = options.ORDER;
			col.sort((a, b) => (a[order] > b[order] ? 1 : -1));
		}
		return col;
	}*/
	private getFilteredDataOptions(data: any[], options: any): InsightResult[] {
		const columns: string[] = options.COLUMNS;
		const results = data.map((d) => Object.fromEntries(columns.map((col) => [col, d[KeyUtil.convertKey(col)]])));

		if ("ORDER" in options) {
			const order = options.ORDER;
			if (typeof order === "string") {
				results.sort((a, b) => (a[order] > b[order] ? 1 : a[order] < b[order] ? -1 : 0));
			}
		}
		return results;
	}
}
