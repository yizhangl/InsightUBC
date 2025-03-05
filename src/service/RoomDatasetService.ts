import * as parse5 from "parse5";
import * as Http from "http";
import {InsightError} from "../controller/IInsightFacade";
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
			const data = await zip.loadAsync(content, {base64: true});

			// Step 1: Extract buildings from index.htm
			const buildings = await this.extractBuildings(data);
			console.log(`Found ${buildings.length} buildings`);

			if (buildings.length === 0) throw new InsightError("No valid buildings found in dataset");

			// Step 2: Extract rooms from each building in parallel
			const roomPromises = buildings.map(async (building) => this.extractRoomsFromBuilding(building, data));
			const roomsArray = await Promise.all(roomPromises);

			console.log(`Extracted total ${roomsArray.flat().length} rooms`);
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

		return shortname && fullname && address && path ? {shortname, fullname, address, path} : null;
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
		console.log(`Processing building: ${building.shortname}`);

		const buildingFile = zip.file(building.path.replace("./", ""));
		if (!buildingFile) {
			console.log(`Missing building file: ${building.path}`);
			return [];
		}

		const buildingHtml = await buildingFile.async("text");
		const buildingRoot = parse5.parse(buildingHtml);
		const rows: any[] = [];

		this.findRoomTable(buildingRoot, rows); // TODO: this is empty. debug it
		console.log(`Found ${rows.length} room rows for building ${building.shortname}`);

		if (rows.length === 0) {
			return [];
		}

		const geoLocation = await this.fetchGeolocation(building.address); // checked

		const extractedRooms = rows
			.map((row) => this.extractRoomData(row, building))
			.filter((room): room is any => room !== null)
			.map((room) => ({ ...room, lat: geoLocation.lat, lon: geoLocation.lon }));

		console.log(`Extracted ${extractedRooms.length} rooms from ${building.shortname}`);

		return extractedRooms;

		// TODO: check this
		return rows
			.map((row) => this.extractRoomData(row, building))
			.filter((room): room is any => room !== null)
			.map((room) => ({ ...room, lat: geoLocation.lat, lon: geoLocation.lon }));
	}

	private findRoomTable(root: any, rows: any[]): void {
		/*if ("nodeName" in node && node.nodeName === "tbody") {
			node.childNodes.forEach((child: any) => {
				if ("nodeName" in child && child.nodeName === "tr") {
					rows.push(parse5.serialize(child));
				}
			});
		}

		if ("childNodes" in node) {
			node.childNodes.forEach((child: any) => this.findRoomTable(child, rows));
		}*/
		if (!root?.childNodes) return;

		for (const child of root.childNodes) {
			if (child.nodeName === "table") {
				const tbodyNode = child.childNodes.find((node: any) => node.nodeName === "tbody");
				if (!tbodyNode) {
					console.log(`No <tbody> found in room table`);
					continue;
				}

				if (tbodyNode?.childNodes) {
					for (const row of tbodyNode.childNodes) {
						if (row.nodeName === "tr") {
							rows.push(row);
						}
					}
				}
			}
			this.findRoomTable(child, rows);
		}
	}

	/**
	 * Extracts room data from a `<tr>` row.
	 */

	private extractRoomData(row: any, building: Building): any | null {
		if (!row.childNodes) return null;

		let roomNumber = ""; let seats = 0; let type = ""; let furniture = "";
		let href = "";

		for (const cell of row.childNodes) {
			if (!cell.attrs) continue;
			const classAttr = cell.attrs.find((attr: any) => attr.name === "class");
			if (!classAttr?.value) continue;

			const className = classAttr.value.trim();
			const textContent = this.extractTextFromNode(cell).trim();

			if (className.includes("views-field-field-room-number")) {
				roomNumber = textContent;
			} else if (className.includes("views-field-field-room-capacity")) {
				seats = parseInt(textContent, 10) || 0;
			} else if (className.includes("views-field-field-room-type")) {
				type = textContent;
			} else if (className.includes("views-field-field-room-furniture")) {
				furniture = textContent;
			} else if (className.includes("views-field-nothing")) {
				const link = cell.childNodes.find((child: any) => child.nodeName === "a");
				if (link?.attrs) {
					const hrefAttr = link.attrs.find((attr: any) => attr.name === "href");
					if (hrefAttr) {
						href = hrefAttr.value || "";
					}
				}
			}
		}
		if (!roomNumber.trim() || seats < 0 || (type === null) || !furniture) {
			return null;
		}

		return {fullname: building.fullname, shortname: building.shortname, number: roomNumber,
			name: `${building.shortname}_${roomNumber}`, address: building.address,
			seats, type, furniture, href,};
	}


	private extractTextFromNode(node: any): string {
		if (!node.childNodes) return "";

		return node.childNodes
			.map((child: any) => {
				if (child.nodeName === "#text") {
					return child.value.trim();
				}
				return this.extractTextFromNode(child);
			})
			.join(" ");
	}

	/*private extractRoomData(row: string, building: Building): any | null {
		const rowNode = parse5.parseFragment(row);
		const roomData: any = {};

		if (!rowNode.childNodes) return null;

		for (const cell of rowNode.childNodes) {
			if (cell.nodeName === "td") continue;

			const classNames =
		}

	}*/

	/**
	 * Fetches geolocation data for a building.
	 */
	private async fetchGeolocation(address: string): Promise<{lat: number; lon: number}> {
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
							resolve({lat: response.lat, lon: response.lon});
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
