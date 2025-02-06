import { Constants } from "../controller/InsightFacade";

export class KeyUtil {
	public static isKey(key: string): boolean {
		return this.isMKey(key) || this.isSKey(key);
	}

	public static isMKey(key: string): boolean {
		const parts = key.split("_");
		if (parts.length !== 2) return false;
		if (parts[0] !== Constants.DATASETID) return false;

		const mKeys = ["avg", "pass", "fail", "audit", "year"];
		return mKeys.includes(parts[1]);
	}

	public static isSKey(key: string): boolean {
		const parts = key.split("_");
		if (parts.length !== 2) return false;
		if (parts[0] !== Constants.DATASETID) return false;

		const sKeys = ["dept", "id", "instructor", "title", "uuid"];
		return sKeys.includes(parts[1]);
	}

	public static isWildcardKey(key: string): boolean {
		// TODO
		const validPattern = /^(\*?[^*]+\*?)$/;
		return typeof key === "string" && validPattern.test(key);
	}

	public static convertKey(key: string): string {
		const parts = key.split("_");
		const keyName = parts[1];
		const keyMap: Record<string, string> = {
			uuid: "id",
			id: "Course",
			title: "Title",
			instructor: "Professor",
			dept: "Subject",
			year: "Year",
			avg: "Avg",
			pass: "Pass",
			fail: "Fail",
			audit: "Audit",
		};

		return keyMap[keyName] ?? keyName;
	}
}
