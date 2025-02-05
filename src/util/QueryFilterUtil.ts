export class QueryFilterUtil {
	public static isFilterKey(key: string): boolean {
		return (
			key === "GT" || key === "LT" || key === "EQ" || key === "IS" || key === "AND" || key === "OR" || key === "NOT"
		);
	}
}
