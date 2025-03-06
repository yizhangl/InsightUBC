import { InsightError, InsightResult, ResultTooLargeError } from "../controller/IInsightFacade";
import { QueryFilterUtil } from "../util/QueryFilterUtil";
import { KeyUtil } from "../util/KeyUtil";
import InsightFacade from "../controller/InsightFacade";
import { ApplyService } from "../service/ApplyService";

export class QueryService {
	// validate query
	private applyService = new ApplyService();

	public validQuery(query: any): string {
		if (!query || typeof query !== "object") {
			throw new InsightError("Query is invalid");
		}

		const queryKeys = Object.keys(query);
		const expectedKeys = new Set(["WHERE", "OPTIONS"]);
		const expectedKeysForTrans = new Set(["WHERE", "OPTIONS", "TRANSFORMATIONS"]);

		if (queryKeys.length === expectedKeys.size) {
			if (!queryKeys.every((key) => expectedKeys.has(key))) {
				throw new InsightError("Query must contain only WHERE and OPTIONS");
			}
		} else if (queryKeys.length === expectedKeysForTrans.size) {
			if (!queryKeys.every((key) => expectedKeysForTrans.has(key))) {
				throw new InsightError("Query must contain only WHERE, OPTIONS, and TRANSFORMATIONS");
			}
		} else {
			throw new InsightError("Query must have exactly WHERE and OPTIONS, or WHERE, OPTIONS, and TRANSFORMATIONS");
		}

		const ids = new Set<string>();
		const applyKeys: string[] = [];

		if (queryKeys.includes("TRANSFORMATIONS")) {
			const fullKeys = this.validTrans(query.TRANSFORMATIONS, ids, applyKeys);
			//console.log("Full keys:", fullKeys);
			this.validOptionsWithTrans(fullKeys, query.OPTIONS);
		}

		this.validWhere(query.WHERE, ids);
		this.validIds(ids);
		//console.log("New apply keys:", applyKeys);
		this.validOptions(query, ids, applyKeys);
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

		this.validFilter(where, ids);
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

	private validOptions(query: any, ids: Set<string>, applyKeys: string[]): void {
		if (!("COLUMNS" in query.OPTIONS) || Object.keys(query.OPTIONS).length === 0)
			throw new InsightError("OPTIONS is invalid1");
		if (!("ORDER" in query.OPTIONS) && Object.keys(query.OPTIONS).length !== 1)
			throw new InsightError("OPTIONS is invalid2");
		if ("ORDER" in query.OPTIONS && Object.keys(query.OPTIONS).length !== 2)
			throw new InsightError("OPTIONS is invalid3");
		this.validateColumns(query.OPTIONS.COLUMNS, ids, applyKeys);
		if ("ORDER" in query.OPTIONS) {
			if (typeof query.OPTIONS.ORDER === "string" || typeof query.OPTIONS.ORDER === "object") {
				this.validateOrder(query.OPTIONS.ORDER, query.OPTIONS.COLUMNS, ids, applyKeys);
				return;
			}
			throw new InsightError("OPTIONS is invalid4");
		}
	}

	private validateColumns(columns: string[], ids: Set<string>, applyKeys: string[]): void {
		const result = columns
			.map((key) => {
				if (typeof key !== "string") return false;
				return KeyUtil.isKey(key, ids) || applyKeys.includes(key);
			})
			.every((k) => {
				return k;
			});

		if (!result) {
			throw new InsightError("OPTIONS is invalid5");
		}
	}

	private validateOrder(order: any, columns: string[], ids: Set<string>, applyKeys: string[]): void {
		if (typeof order === "string") {
			if (!columns.includes(order) && !applyKeys.includes(order)) throw new InsightError("OPTIONS is invalid6");
			if (applyKeys.includes(order)) return;
			const parts = order.split("_");
			if (parts.length !== 2) throw new InsightError("OPTIONS is invalid7"); // order key must be in format key_name
			ids.add(parts[0]);
		} else {
			const keys = Object.keys(order);
			if (keys.length !== 2 && keys.includes("dir") && keys.includes("keys"))
				throw new InsightError("OPTIONS is invalid8");
			const dir = order.dir;
			if (!KeyUtil.isDirection(dir)) throw new InsightError("dir is wrong");
			const anykeys = order.keys;
			if (!(Array.isArray(anykeys) && anykeys.length > 0)) throw new InsightError("anykeys is invalid");
			const result = anykeys.every((key) => {
				return columns.includes(key) || applyKeys.includes(key);
			});
			if (!result) throw new InsightError("OPTIONS is invalid9");
		}
	}

	// perform query
	public performQueryHelper(query: any, data: any): InsightResult[] {
		//console.log("Original Data Size:", data.data.length);
		//console.log("Original Data:", data.data);
		const filterWhereData = this.filterData(data.data, query.WHERE);
		//console.log("Filtered Data Size:", filterWhereData.length);
		//console.log(filterWhereData.length);
		//const filterOptionsData = this.getFilteredDataOptions(filterWhereData, query.OPTIONS);

		let transformedData = filterWhereData;
		//console.log(query);
		let projectData: InsightResult[] = [];
		if (query.TRANSFORMATIONS) {
			transformedData = this.applyTransformations(query.TRANSFORMATIONS, transformedData);
			//console.log("Transformed Data:", transformedData);
			projectData = this.getFilteredDataOptionsTrans(transformedData, query.OPTIONS);
		} else {
			//console.log(query.OPTIONS.COLUMNS);
			projectData = this.getFilteredDataOptions(transformedData, query.OPTIONS);
			//console.log("Projected Data:", projectData);
		}

		/*if (query.OPTIONS.ORDER) {
            this.applySorting(query.OPTIONS.ORDER, projectData);
        }*/

		//console.log("Final Result Data:", projectData);

		if (projectData.length > InsightFacade.RESULT_LIMIT) {
			throw new ResultTooLargeError("Too many results");
		}
		//console.log(filterOptionsData.length);
		return projectData;
		//console.log(filterOptionsData);
	}

	private filterData(data: any[], where: any): any[] {
		if (!where || Object.keys(where).length === 0) return data;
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
			return this.performSort(order, results);
		}
		return results;
	}

	private getFilteredDataOptionsTrans(data: any[], options: any): InsightResult[] {
		const columns: string[] = options.COLUMNS;
		const results = data.map((d) => Object.fromEntries(columns.map((col) => [col, d[col]])));

		if ("ORDER" in options) {
			const order = options.ORDER;
			return this.performSort(order, results);
		}
		return results;
	}

	private performSort(order: any, data: any[]): any[] {
		return data.sort((a: any, b: any) => {
			const { dir, keys } = this.getDirAndKeys(order);

			while (keys.length > 0) {
				const key: string | undefined = keys.shift();
				if (!key) {
					return 0;
				}

				const valA = a[key];
				const valB = b[key];
				if (typeof valA !== "number") {
					if (valA < valB || valB < valA) {
						const isALessThanB = valA < valB ? -1 : 1;
						return dir === "UP" ? isALessThanB : -1 * isALessThanB;
					}
				}
				if (valA - valB !== 0) {
					return dir === "UP" ? valA - valB : -1 * (valA - valB);
				}
			}
			return 0;
		});
	}

	private getDirAndKeys(order: any): { dir: string; keys: string[] } {
		let dir = "UP";
		let keys: string[] = [];

		if (typeof order !== "string") {
			dir = order.dir;
			keys = keys.concat(order.keys);
		} else {
			keys.push(order);
		}
		return { dir, keys };
	}

	private validTrans(trans: any, ids: Set<string>, applyKeys: string[]): string[] {
		if (!trans || typeof trans !== "object" || !trans.GROUP || !trans.APPLY) {
			throw new InsightError("Query is invalid");
		}
		if (Object.keys(trans).length !== 2) throw new InsightError("Query is invalid");

		this.validGroup(trans.GROUP, ids);
		this.validApply(trans.APPLY, ids, applyKeys);
		//console.log("Apply keys:", applyKeys);
		return applyKeys.concat(trans.GROUP);
	}

	private validGroup(group: string[], ids: Set<string>): void {
		const result = group
			.map((key) => {
				if (typeof key !== "string") return false;
				return KeyUtil.isKey(key, ids);
			})
			.every((k) => {
				return k;
			});

		if (!result) {
			throw new InsightError("Group key is invalid");
		}
	}

	private validApply(applyRules: any[], ids: Set<string>, applyKeys: string[]): void {
		applyRules.forEach((applyRule) => {
			if (typeof applyRule !== "object") throw new InsightError("Apply rule is invalid");

			const applyKey = KeyUtil.getKey(applyRule);
			const value = applyRule[applyKey];

			if (typeof value !== "object") throw new InsightError("Apply value is invalid");
			const applyToken = KeyUtil.getKey(value);
			const key = value[applyToken];

			if (
				KeyUtil.isKey(key, ids) &&
				KeyUtil.isApplyToken(applyToken) &&
				KeyUtil.validApplyKey(applyKey) &&
				KeyUtil.validKeyWithApplyToken(key, applyToken)
			) {
				applyKeys.push(applyKey);
			} else {
				throw new InsightError("Apply rule is invalid");
			}
		});
	}

	private validOptionsWithTrans(fullKeys: string[], options: any): void {
		const columns = options.COLUMNS;
		const result = columns.every((key: string) => {
			return fullKeys.includes(key);
		});
		if (!result) {
			throw new InsightError("Keys in COLUMNS must be in GROUP or APPLY when TRANSFORMATIONS is present");
		}
	}

	private applyTransformations(transformations: any, data: any[]): any[] {
		const groupData = new Map<string, any[]>();

		for (const entry of data) {
			const GKey = transformations.GROUP.map((key: string) => {
				const extractedKey = key.split("_")[1];
				return entry[extractedKey] ?? "";
			}).join("_");

			//console.log("GKey:", GKey);
			if (!groupData.has(GKey)) {
				groupData.set(GKey, []);
			}
			groupData.get(GKey)?.push(entry);
		}

		//console.log("Group Data:", groupData);

		return this.getApply(groupData, transformations);
	}

	private getApply(groupData: Map<string, any[]>, transformations: any): any[] {
		const transformedData: any[] = [];

		for (const entries of groupData.values()) {
			const NEntry: any = this.applyService.extractGroupData(entries, transformations.GROUP);
			this.applyService.applyTransformationsRule(entries, transformations.APPLY, NEntry);
			transformedData.push(NEntry);
		}

		return transformedData;
	}

	/*private extractGroupData(entries: any[], groupKeys: string[]): any {
        return groupKeys.reduce((acc, key) => {
            const extractedKey = key.split("_")[1];
            acc[key] = entries[0][extractedKey] ?? null;
            return acc;
        }, {} as any);
    }

    private applyTransformationsRule(entries: any[], applyRules: any[], NEntry: any): void {
        for (const applyRule of applyRules) {
            const applyKey = Object.keys(applyRule)[0];
            const applyToken = Object.keys(applyRule[applyKey])[0];
            const targetKey = applyRule[applyKey][applyToken];
            const extractedKey = targetKey.split("_")[1];

            const values = entries.map(e => e[extractedKey]).filter(v => typeof v === "number");
            NEntry[applyKey] = this.calculateAggregation(values, applyToken);
        }
    }

    private calculateAggregation(values: number[], applyToken: string): number | null {
        if (values.length === 0) return null;

        switch (applyToken) {
            case "MAX": return Math.max(...values);
            case "MIN": return Math.min(...values);
            case "AVG": return parseFloat((values.reduce((sum, v) => sum + v, 0) / values.length).toFixed(2));
            case "SUM": return parseFloat(values.reduce((sum, v) => sum + v, 0).toFixed(2));
            case "COUNT": return new Set(values).size;
            default: throw new InsightError("Invalid token");
        }
    }


    private getApply(groupData: Map<string, any[]>, transformations: any) {
        const transformedData: any[] = [];
        for (const entries of groupData.values()) {
            const NEntry: any = {};
            for (const key of transformations.GROUP) {
                const extractedKey = key.split("_")[1];
                NEntry[key] = entries[0][extractedKey] ?? null;
            }
            for (const applyRule of transformations.APPLY) {
                const applyKey = Object.keys(applyRule)[0];
                const applyToken = Object.keys(applyRule[applyKey])[0];
                const targetKey = applyRule[applyKey][applyToken];
                const extractedKey = targetKey.split("_")[1];

                const values = entries.map((e) => e[extractedKey]).filter((v) => typeof v === "number");
                if (values.length === 0) {
                    NEntry[applyKey] = null;
                    continue;
                }

                try {
                    if (applyToken === "MAX") {
                        NEntry[applyKey] = values.length > 0 ? Math.max(...values) : null;
                    } else if (applyToken === "MIN") {
                        NEntry[applyKey] = values.length > 0 ? Math.min(...values) : null;
                    } else if (applyToken === "AVG") {
                        const avg = values.reduce((sum, v) => sum + v, 0) / values.length;
                        NEntry[applyKey] = parseFloat(avg.toFixed(2));
                    } else if (applyToken === "SUM") {
                        NEntry[applyKey] = parseFloat(values.reduce((sum, v) => sum + v, 0).toFixed(2));
                    } else if (applyToken === "COUNT") {
                        NEntry[applyKey] = new Set(values).size;
                    } else {
                        throw new InsightError("Invalid token");
                    }
                } catch (err) {
                    throw new InsightError(`Error: ${err}`);
                }
            }
            transformedData.push(NEntry);
        }
        return transformedData;
    }*/
}
