import * as parse5 from "parse5";
import * as Http from "http";
import { InsightError } from "../controller/IInsightFacade";
import JSZip from "jszip";

interface Building {
	shortname: string;
	fullname: string;
	address: string;
	path: string;
}

export class RoomDatasetService {
	/**
	 * Extracts room dataset from the base64-encoded zip file content.
	 */
	public async extractRooms(content: string): Promise<any[]> {
		try {
			const zip = new JSZip();
			const data = await zip.loadAsync(content, { base64: true });

			// Step 1: Extract buildings from index.htm
			const buildings = await this.extractBuildings(data);
			if (buildings.length === 0) throw new InsightError("No valid buildings found in dataset");

			// Step 2: Extract rooms from each building in parallel
			const roomPromises = buildings.map(async (building) => this.extractRoomsFromBuilding(building, data));
			const roomsArray = await Promise.all(roomPromises);

			// Flatten the array of room lists
			return roomsArray.flat();
		} catch (err) {
			throw new InsightError(`Error extracting rooms: ${err}`);
		}
	}

	/**
	 * Extracts buildings metadata from index.htm.
	 */
	private async extractBuildings(zip: JSZip): Promise<Building[]> {
		const indexFile = zip.file("index.htm");
		if (!indexFile) throw new InsightError("Missing index.htm in dataset");

		const indexHtml = await indexFile.async("text");
		const indexRoot = parse5.parse(indexHtml);

		const buildingTable = this.findTable(indexRoot);
		if (!buildingTable) throw new InsightError("No valid building table found");

		const rows = this.findRows(buildingTable);
		if (rows.length === 0) throw new InsightError("No valid buildings found in dataset");

		return rows.map((row) => this.extractBuildingData(row)).filter((b): b is Building => b !== null);
	}

	/**
	 * Finds the first `<table>` element in an HTML document.
	 */
	private findTable(node: any): any | null {
		if (!node || typeof node !== "object") return null;
		if (node.nodeName === "table") return node;

		if (node.childNodes) {
			for (const child of node.childNodes) {
				const found = this.findTable(child);
				if (found) return found;
			}
		}
		return null;
	}

	/**
	 * Extracts `<tr>` rows from a `<table>` element.
	 */
	private findRows(table: any): any[] {
		if (!table.childNodes) return [];

		for (const child of table.childNodes) {
			if (child.nodeName === "tbody") {
				return child.childNodes.filter((node: any) => node.nodeName === "tr");
			}
		}

		return [];
	}

	/**
	 * Extracts building data (shortname, fullname, address, and path) from a `<tr>` row.
	 */
	private extractBuildingData(row: any): Building | null {
		if (!row.childNodes) return null;

		let shortname = "";
		let fullname = "";
		let address = "";
		let path = "";

		for (const cell of row.childNodes) {
			if (cell.nodeName === "td" && cell.attrs) {
				const classAttr = cell.attrs.find((attr: any) => attr.name === "class");
				if (!classAttr) continue;

				const className = classAttr.value;

				if (className.includes("views-field-field-building-code")) {
					shortname = this.getTextContent(cell);
				} else if (className.includes("views-field-title")) {
					const link = cell.childNodes.find((child: any) => child.nodeName === "a");
					if (link) {
						fullname = link.attrs.find((attr: any) => attr.name === "title")?.value || "";
						path = link.attrs.find((attr: any) => attr.name === "href")?.value || "";
					}
				} else if (className.includes("views-field-field-building-address")) {
					address = this.getTextContent(cell);
				}
			}
		}

		return shortname && fullname && address && path ? { shortname, fullname, address, path } : null;
	}

	/**
	 * Helper function to extract text content from an HTML node.
	 */
	private getTextContent(node: any): string {
		return node.childNodes?.map((n: any) => (n.value ? n.value.trim() : "")).join(" ") || "";
	}

	/**
	 * Extracts rooms from a building HTML file.
	 */
	private async extractRoomsFromBuilding(building: Building, zip: JSZip): Promise<any[]> {
		const buildingFile = zip.file(building.path.replace("./", ""));
		if (!buildingFile) return [];

		const buildingHtml = await buildingFile.async("text");
		const buildingRoot = parse5.parse(buildingHtml);
		const rows: string[] = [];
		this.findRoomTable(buildingRoot, rows); // TODO: this is empty. debug it
		console.log(rows);

		const geoLocation = await this.fetchGeolocation(building.address); // checked

		// TODO: check this
		const rooms = rows.map((row) => this.extractRoomData(row, building)).filter((r): r is any => r !== null);

		return rooms.map((room) => ({ ...room, lat: geoLocation.lat, lon: geoLocation.lon }));
	}

	private findRoomTable(node: any, rows: any[]): void {
		if ("nodeName" in node && node.nodeName === "tbody") {
			rows.push(node);
		}

		if ("childNodes" in node) {
			node.childNodes.forEach((child: any) => this.findRoomTable(child, rows));
		}
	}

	/**
	 * Extracts room data from a `<tr>` row.
	 */
	private extractRoomData(row: any, building: Building): any | null {
		// console.log(`🏢 Processing building: ${building.shortname}`);
		if (!row.childNodes) return null;

		let roomNumber = "";
		let seats = 0;
		let type = "";
		let furniture = "";
		let href = "";

		for (const cell of row.childNodes) {
			if (cell.nodeName === "td" && cell.attrs) {
				const classAttr = cell.attrs.find((attr: any) => attr.name === "class");
				if (!classAttr) continue;

				const className = classAttr.value;

				if (className.includes("views-field-field-room-number")) {
					roomNumber = cell.childNodes[0]?.value.trim() || "";
				} else if (className.includes("views-field-field-room-capacity")) {
					seats = parseInt(cell.childNodes[0]?.value.trim() || "0", 10);
				} else if (className.includes("views-field-field-room-type")) {
					type = cell.childNodes[0]?.value.trim() || "";
				} else if (className.includes("views-field-field-room-furniture")) {
					furniture = cell.childNodes[0]?.value.trim() || "";
				} else if (className.includes("views-field-nothing")) {
					const link = cell.childNodes.find((child: any) => child.nodeName === "a");
					if (link) href = link.attrs.find((attr: any) => attr.name === "href")?.value || "";
				}
			}
		}

		return roomNumber && seats > 0
			? {
					fullname: building.fullname,
					shortname: building.shortname,
					number: roomNumber,
					name: `${building.shortname}_${roomNumber}`,
					address: building.address,
					seats,
					type,
					furniture,
					href,
				}
			: null;
	}

	/**
	 * Fetches geolocation data for a building.
	 */
	private async fetchGeolocation(address: string): Promise<{ lat: number; lon: number }> {
		return new Promise((resolve, reject) => {
			const encodedAddress = encodeURIComponent(address);
			const url = `http://cs310.students.cs.ubc.ca:11316/api/v1/project_team253/${encodedAddress}`;

			Http.get(url, (res) => {
				let data = "";

				res.on("data", (chunk) => {
					data += chunk;
				});

				res.on("end", () => {
					try {
						const response = JSON.parse(data);
						if (response.lat !== undefined && response.lon !== undefined) {
							resolve({ lat: response.lat, lon: response.lon });
						} else {
							reject(new InsightError("Failed to fetch geolocation"));
						}
					} catch (_err) {
						reject(new InsightError("Invalid geolocation response"));
					}
				});
			}).on("error", () => {
				reject(new InsightError("Geolocation API error"));
			});
		});
	}
}
