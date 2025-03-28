import { InsightError } from "../controller/IInsightFacade";
import { KeyUtil } from "./KeyUtil";

export class QueryFilterUtil {
	public static isFilterKey(key: string): boolean {
		return (
			key === "GT" || key === "LT" || key === "EQ" || key === "IS" || key === "AND" || key === "OR" || key === "NOT"
		);
	}

	public static intersect(resultSet: any[][]): any[] {
		return resultSet.reduce((acc: any[], curr: any[]) => {
			return acc.filter((i: any) => curr.includes(i));
		});
	}

	public static union(resultSet: any[][]): any[] {
		const result = resultSet.reduce((acc: any[], curr: any[]) => {
			return acc.concat(curr);
		});
		return Array.from(new Set(result)); // make sure no duplicates
	}

	public static exclude(data: any[], exclude: any[]): any[] {
		return data.filter((item) => !exclude.includes(item));
	}

	public static validIS(where: any, ids: Set<string>): void {
		if ("IS" in where) {
			const SCOMPARISON = where.IS;
			if (SCOMPARISON === null) throw new InsightError("SComparison is invalid");

			const keys = Object.keys(SCOMPARISON);
			if (keys.length !== 1) throw new InsightError("More than one key in SComparison");
			if (typeof keys[0] !== "string") throw new InsightError("Invalid SComparison key: ${keys[0]}");
			if (!KeyUtil.isSKey(keys[0], ids)) throw new InsightError("Invalid SComparison key: ${keys[0]}");
			if (typeof SCOMPARISON[keys[0]] !== "string") throw new InsightError("SComparison value is invalid");
			if (!KeyUtil.isWildcardKey(SCOMPARISON[keys[0]])) {
				throw new InsightError('Invalid wildcard format: "${SCOMPARISON[keys[0]]}');
			}

			ids.add(keys[0].split("_")[0]);
		}
	}

	public static validMComparator(where: any, ids: Set<string>): void {
		if ("LT" in where || "GT" in where || "EQ" in where) {
			let MCOMPARATOR: any;

			if ("LT" in where) MCOMPARATOR = where.LT;
			if ("GT" in where) MCOMPARATOR = where.GT;
			if ("EQ" in where) MCOMPARATOR = where.EQ;

			if (MCOMPARATOR === null || undefined) throw new InsightError("MComparison is invalid");

			const keys = Object.keys(MCOMPARATOR);
			if (keys.length !== 1) throw new InsightError("More than one key in MComparison");
			if (!KeyUtil.isMKey(keys[0], ids)) throw new InsightError("Invalid MComparison key: ${keys[0]}");
			if (typeof MCOMPARATOR[keys[0]] !== "number") throw new InsightError("MComparison value is invalid");

			ids.add(keys[0].split("_")[0]);
		}
	}

	public static filterIS(key: string, value: string, data: any[]): any[] {
		const field = KeyUtil.convertKey(key);
		if (value.startsWith("*") && value.endsWith("*")) {
			return data.filter((d) => {
				const s: string = d[field];
				return s.includes(value.replaceAll("*", ""));
			});
		} else if (value.startsWith("*")) {
			return data.filter((d) => {
				const s: string = d[field];
				return s.endsWith(value.replace("*", ""));
			});
		} else if (value.endsWith("*")) {
			return data.filter((d) => {
				const s: string = d[field];
				return s.startsWith(value.replace("*", ""));
			});
		} else {
			return data.filter((d) => {
				const s: string = d[field];
				return s === value;
			});
		}
	}
}
