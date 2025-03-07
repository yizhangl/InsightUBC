import { InsightResult } from "../controller/IInsightFacade";
import { KeyUtil } from "./KeyUtil";

export abstract class DataFilterUtil {
	protected abstract getColumnValue(data: any, col: string): any;

	public getFilteredDataOptions(data: any[], options: any): InsightResult[] {
		const columns: string[] = options.COLUMNS;
		const results = data.map((d) => Object.fromEntries(columns.map((col) => [col, this.getColumnValue(d, col)])));

		if ("ORDER" in options) {
			const order = options.ORDER;
			return this.performSort(order, results);
		}
		return results;
	}

	// TODO: Sort by multiple keys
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
}

export class DataFilterUtilWithKeyConversion extends DataFilterUtil {
	protected getColumnValue(data: any, col: string): any {
		return data[KeyUtil.convertKey(col)];
	}
}

export class DataFilterUtilWithoutKeyConversion extends DataFilterUtil {
	protected getColumnValue(data: any, col: string): any {
		return data[col];
	}
}
