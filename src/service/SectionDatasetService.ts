import JSZip from "jszip";
import { InsightError } from "../controller/IInsightFacade";
import { InsightDatabase } from "../controller/InsightFacade";
import fs from "fs-extra";
import { KeyUtil } from "../util/KeyUtil";

export class SectionDatasetService {
	public static SECTION_OVERALL = 1900;

	public async extractSections(content: string): Promise<any[]> {
		const zipFile = await JSZip.loadAsync(content, { base64: true });
		const txtFiles = Object.keys(zipFile.files);

		const sectionPromises = txtFiles.map(async (file) => {
			if (!txtFiles.some((singlefile) => singlefile.startsWith("courses/"))) {
				throw new InsightError(`File "${file}" is in wrong dir`);
			}
			const fileContent = await zipFile.files[file].async("string");

			if (!this.isJsonFormat(fileContent)) return [];

			try {
				const jsonData = JSON.parse(fileContent);

				if (jsonData.result && Array.isArray(jsonData.result)) {
					return jsonData.result
						.filter((section: any) => KeyUtil.isValidSection(section))
						.map((section: any) => ({
							id: String(section.id),
							Course: String(section.Course),
							Title: String(section.Title),
							Professor: String(section.Professor),
							Subject: String(section.Subject),
							Year: section.Section === "overall" ? SectionDatasetService.SECTION_OVERALL : Number(section.Year),
							Avg: Number(section.Avg),
							Pass: Number(section.Pass),
							Fail: Number(section.Fail),
							Audit: Number(section.Audit),
						}));
				}
			} catch (_err) {
				return [];
			}
		});

		// Wait for all promises to resolve
		const sections = await Promise.all(sectionPromises);
		return sections.flat(); // flatten the array
	}

	public async saveDatasetToDisk(id: string, dataset: InsightDatabase): Promise<void> {
		const folder = "./data";
		try {
			await fs.ensureDir(folder);
			await fs.writeJson(`./data/${id}.json`, JSON.stringify(dataset));
		} catch (err) {
			throw new InsightError(`Failed to save dataset to disk: ${err}`);
		}
	}

	private isJsonFormat(fileContent: string): boolean {
		if (!fileContent.trim()) return false;
		try {
			JSON.parse(fileContent);
			return true;
		} catch {
			return false;
		}
	}
}
