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
}
