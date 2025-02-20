export class KeyUtil {
	public static isKey(key: string, ids: Set<string>): boolean {
		return this.isMKey(key, ids) || this.isSKey(key, ids);
	}

	public static isMKey(key: string, ids: Set<string>): boolean {
		if (typeof key !== "string") return false;
		if (!key.includes("_")) return false;
		const parts = key.split("_");
		if (parts.length !== 2) return false;

		const mKeys = ["avg", "pass", "fail", "audit", "year"];
		if (!mKeys.includes(parts[1])) return false;
		ids.add(parts[0]);
		return true;
	}

	public static isSKey(key: string, ids: Set<string>): boolean {
		if (typeof key !== "string") return false;
		if (!key.includes("_")) return false;
		const parts = key.split("_");
		if (parts.length !== 2) return false;

		const sKeys = ["dept", "id", "instructor", "title", "uuid"];
		if (!sKeys.includes(parts[1])) return false;
		ids.add(parts[0]);
		return true;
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
}
