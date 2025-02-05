import { Constants } from "../controller/InsightFacade";

export class KeyUtil {
	public static isKey(key: string): boolean {
		const parts = key.split("_");
		if (parts.length !== 2) return false;
		if (parts[0] !== Constants.DATASETID) return false;

		return this.isMKey(parts[1]) || this.isSKey(parts[1]);
	}

	public static isMKey(key: string): boolean {
		const mKeys = ["avg", "pass", "fail", "audit", "year"];
		return mKeys.includes(key);
	}

	public static isSKey(key: string): boolean {
		const sKeys = ["dept", "id", "instructor", "title", "uuid"];
		return sKeys.includes(key);
	}
}
