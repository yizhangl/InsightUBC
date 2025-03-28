import { InsightError } from "../controller/IInsightFacade";

export class KeyUtil {
	public static isKey(key: string, ids: Set<string>): boolean {
		return this.isMKey(key, ids) || this.isSKey(key, ids);
	}

	public static isMKey(key: string, ids: Set<string>): boolean {
		if (typeof key !== "string") return false;
		if (!key.includes("_")) return false;
		const parts = key.split("_");
		if (parts.length !== 2) return false;

		const sectionKeys = ["avg", "pass", "fail", "audit", "year"];
		const roomKeys = ["lat", "lon", "seats"];
		if (!sectionKeys.concat(roomKeys).includes(parts[1])) return false;
		ids.add(parts[0]);
		return true;
	}

	public static isSKey(key: string, ids: Set<string>): boolean {
		if (typeof key !== "string") return false;
		if (!key.includes("_")) return false;
		const parts = key.split("_");
		if (parts.length !== 2) return false;

		const sectionKeys = ["dept", "id", "instructor", "title", "uuid"];
		const roomKeys = ["fullname", "shortname", "number", "name", "address", "type", "furniture", "href"];
		if (!sectionKeys.concat(roomKeys).includes(parts[1])) return false;
		ids.add(parts[0]);
		return true;
	}

	public static isWildcardKey(key: string): boolean {
		// TODO
		const validPattern = /^(\*?[^*]+\*?)$/;
		return typeof key === 'string' && (validPattern.test(key) || key === "" || key === "*");
	}

	public static convertKey(key: string): string {
		if (!key.includes("_")) return key;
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

	public static isValidSection(section: any): boolean {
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

	public static isValidRoom(room: any): boolean {
		const roomRequiredFields = [
			"fullname",
			"shortname",
			"number",
			"name",
			"address",
			"lat",
			"lon",
			"seats",
			"type",
			"furniture",
			"href",
		];
		return roomRequiredFields.every((field) => field in room);
	}

	public static getKey(query: any): string {
		const keys1 = Object.keys(query);
		if (keys1.length > 1) throw new InsightError("More than one key in the query");
		return keys1[0];
	}

	public static isApplyToken(applyToken: string): boolean {
		return ["MAX", "MIN", "AVG", "COUNT", "SUM"].includes(applyToken);
	}

	public static validApplyKey(applyKey: string): boolean {
		return !applyKey.includes("_");
	}

	public static validKeyWithApplyToken(key: string, applyToken: string): boolean {
		if (["MAX", "MIN", "AVG", "SUM"].includes(applyToken)) {
			if (!this.isMKey(key, new Set())) return false;
		}
		return true;
	}

	public static isDirection(dir: string): boolean {
		return ["UP", "DOWN"].includes(dir);
	}
}
