import { InsightError } from "../controller/IInsightFacade";
import { KeyUtil } from "../util/KeyUtil";
import Decimal from "decimal.js";

export class ApplyService {
	public extractGroupData(entries: any[], groupKeys: string[]): any {
		return groupKeys.reduce((acc, key) => {
			const extractedKey = KeyUtil.convertKey(key);
			acc[key] = entries[0][extractedKey] ?? null;
			return acc;
		}, {} as any);
	}

	public applyTransformationsRule(entries: any[], applyRules: any[], NEntry: any): void {
		for (const applyRule of applyRules) {
			const applyKey = Object.keys(applyRule)[0];
			if (applyKey in NEntry) {
				throw new InsightError(`Duplicate apply key detected: ${applyKey}`);
			}

			const applyToken = Object.keys(applyRule[applyKey])[0];
			const targetKey = applyRule[applyKey][applyToken];
			const extractedKey = KeyUtil.convertKey(targetKey);

			const values = entries.map((e) => e[extractedKey]).filter((v) => typeof v === "number" || typeof v === "string");
			NEntry[applyKey] = this.calculateAggregation(values, applyToken);
		}
	}

	private calculateAggregation(values: any[], applyToken: string): number | null {
		if (values.length === 0) return null;

		switch (applyToken) {
			case "MAX":
				return Math.max(...values);
			case "MIN":
				return Math.min(...values);
			case "AVG":
				const totalValue: Decimal = values
					.map((d) => {
						return new Decimal(d);
					})
					.reduce((a: Decimal, b: Decimal) => {
						return a.add(b);
					});
				const avg = totalValue.toNumber() / values.length;
				return Number(avg.toFixed(2));
			case "SUM":
				const sum = values.reduce((a: number, b: number) => {
					return a + b;
				});
				return Number(sum.toFixed(2));
			case "COUNT":
				return new Set(values).size;
			default:
				throw new InsightError("Invalid token");
		}
	}
}
