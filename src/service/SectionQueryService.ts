import { InsightError, InsightResult, ResultTooLargeError } from "../controller/IInsightFacade";
import { QueryFilterUtil } from "../util/QueryFilterUtil";
import { KeyUtil } from "../util/KeyUtil";
import InsightFacade from "../controller/InsightFacade";

export class SectionQueryService {
	// validate query
	public validQuery(query: any): string {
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
			throw new InsightError("OPTIONS is invalid1");
		if (!("ORDER" in query.OPTIONS) && Object.keys(query.OPTIONS).length !== 1)
			throw new InsightError("OPTIONS is invalid2");
		if ("ORDER" in query.OPTIONS && Object.keys(query.OPTIONS).length !== 2)
			throw new InsightError("OPTIONS is invalid3");
		this.validateColumns(query.OPTIONS.COLUMNS, ids);
		if ("ORDER" in query.OPTIONS) {
			if (typeof query.OPTIONS.ORDER === "string") {
				this.validateOrder(query.OPTIONS.ORDER, query.OPTIONS.COLUMNS, ids);
				return;
			}
			throw new InsightError("OPTIONS is invalid4");
		}
	}

	private validateColumns(columns: string[], ids: Set<string>): void {
		const result = columns
			.map((key) => {
				if (typeof key !== "string") return false;
				return KeyUtil.isKey(key, ids);
			})
			.every((k) => {
				return k;
			});

		if (!result) {
			throw new InsightError("OPTIONS is invalid5");
		}
	}

	private validateOrder(order: string, columns: string[], ids: Set<string>): void {
		if (!columns.includes(order)) throw new InsightError("OPTIONS is invalid6"); // order key must be in columns
		const parts = order.split("_");
		if (parts.length !== 2) throw new InsightError("OPTIONS is invalid7"); // order key must be in format key_name
		ids.add(parts[0]);
	}

	// perform query
	public performQueryHelper(query: any, data: any): InsightResult[] {
		const filterWhereData = this.filterData(data.data, query.WHERE);
		//console.log(filterWhereData.length);
		const filterOptionsData = this.getFilteredDataOptions(filterWhereData, query.OPTIONS);

		if (filterOptionsData.length > InsightFacade.RESULT_LIMIT) {
			throw new ResultTooLargeError("Too many results");
		}
		//console.log(filterOptionsData.length);
		return filterOptionsData;
		//console.log(filterOptionsData);
	}

	private filterData(data: any[], where: any): any[] {
		if (Object.keys(where).length === 0) return data;
		/*if (!where) return data;*/

		if ("AND" in where) {
			return QueryFilterUtil.intersect(where.AND.map((q: any) => this.filterData(data, q)));
		}

		if ("OR" in where) {
			return QueryFilterUtil.union(where.OR.map((q: any) => this.filterData(data, q)));
		}

		if ("GT" in where || "LT" in where || "EQ" in where) {
			const MCOMPARATOR = where.GT || where.LT || where.EQ;
			const key = Object.keys(MCOMPARATOR)[0];
			const value = MCOMPARATOR[key];
			const field = KeyUtil.convertKey(key);

			if (typeof value !== "number") {
				throw new InsightError("Comparison value must be a number");
			}
			/*return data.filter((item) =>
				where.GT ? item[field] > value : where.LT ? item[field] < value : item[field] === value
			);*/
			if ("GT" in where) return data.filter((item) => item[field] > value);
			if ("LT" in where) return data.filter((item) => item[field] < value);
			if ("EQ" in where) return data.filter((item) => item[field] === value);

			throw new InsightError("MComparison error!");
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
