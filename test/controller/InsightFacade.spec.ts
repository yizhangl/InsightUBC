import {
	IInsightFacade,
	InsightDatasetKind,
	InsightError,
	InsightResult,
	NotFoundError,
	ResultTooLargeError,
} from "../../src/controller/IInsightFacade";
import InsightFacade from "../../src/controller/InsightFacade";
import { clearDisk, getContentFromArchives, loadTestQuery } from "../TestUtil";

import { expect, use } from "chai";
import chaiAsPromised from "chai-as-promised";
import { beforeEach } from "mocha";

use(chaiAsPromised);

export interface ITestQuery {
	title?: string;
	input: unknown;
	errorExpected: boolean;
	expected: any;
}

describe("InsightFacade", function () {
	let facade: IInsightFacade;

	// Declare datasets used in tests. You should add more datasets like this!
	let sections: string;
	let subSections: string;
	let emptySections: string;
	let subSections2: string;
	let lack1: string;
	let lack2: string;
	let lack3: string;
	let lack4: string;
	let lack5: string;
	let lack6: string;
	let lack7: string;
	let lack8: string;
	let lack9: string;
	let lack10: string;
	let emptyFolder: string;
	let strangeFolder: string;
	let dirWrong: string;
	// For testing the new campus dataset
	let campus: string;
	let lackroom1: string;
	let lackroom2: string;
	let lackroom3: string;
	let lackroom4: string;
	let lackroom5: string;
	let lacktype: string;

	before(async function () {
		// This block runs once and loads the datasets.
		sections = await getContentFromArchives("pair.zip");
		subSections = await getContentFromArchives("sub.zip"); // numRows is 2
		emptySections = await getContentFromArchives("emptySection.zip"); // numRows is 0
		subSections2 = await getContentFromArchives("sub2.zip"); // numRows is 6
		emptyFolder = await getContentFromArchives("empty.zip");
		strangeFolder = await getContentFromArchives("strange.zip");
		dirWrong = await getContentFromArchives("dirWrong.zip");

		// invalid datasets with json errors
		lack1 = await getContentFromArchives("lack1.zip");
		lack2 = await getContentFromArchives("lack2.zip");
		lack3 = await getContentFromArchives("lack3.zip");
		lack4 = await getContentFromArchives("lack4.zip");
		lack5 = await getContentFromArchives("lack5.zip");
		lack6 = await getContentFromArchives("lack6.zip");
		lack7 = await getContentFromArchives("lack7.zip");
		lack8 = await getContentFromArchives("lack8.zip");
		lack9 = await getContentFromArchives("lack9.zip");
		lack10 = await getContentFromArchives("lack10.zip");

		// Load the new campus dataset
		campus = await getContentFromArchives("campus.zip");

		// invalid campus room dataset
		lackroom1 = await getContentFromArchives("lackroom1.zip");
		lackroom2 = await getContentFromArchives("lackroom2.zip");
		lackroom3 = await getContentFromArchives("lackroom3.zip");
		lackroom4 = await getContentFromArchives("lackroom4.zip");
		lackroom5 = await getContentFromArchives("lackroom5.zip");
		lacktype = await getContentFromArchives("lacktype.zip");

		// Just in case there is anything hanging around from a previous run of the test suite
		await clearDisk();
	});

	describe("AddDataset", function () {
		beforeEach(async function () {
			await clearDisk();
			facade = new InsightFacade();
		});

		it("should reject with an empty dataset id", async function () {
			// Read the "Free Mutant Walkthrough" in the spec for tips on how to get started!
			try {
				await facade.addDataset("", subSections, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject ids with underscore", async function () {
			try {
				await facade.addDataset("invalid_id", subSections, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject ids with only whitespace", async function () {
			try {
				await facade.addDataset("  ", subSections, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject with duplicate dataset ids", async function () {
			try {
				await facade.addDataset("sections", subSections, InsightDatasetKind.Sections);
				await facade.addDataset("sections", subSections, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject invalid dataset content", async function () {
			try {
				await facade.addDataset("sections", "invalid", InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject invalid dataset content with null", async function () {
			try {
				await facade.addDataset("sections", null as any, InsightDatasetKind.Sections);
				expect.fail("Should have thrown Error!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject invalid dataset content with empty string", async function () {
			try {
				await facade.addDataset("sections", "", InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject datasets with empty sections", async function () {
			try {
				await facade.addDataset("invalid", emptySections, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject datasets with lack of column 1, id", async function () {
			try {
				await facade.addDataset("invalid", lack1, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject datasets with lack of column 2, course", async function () {
			try {
				await facade.addDataset("invalid", lack2, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject datasets with lack of column 3, title", async function () {
			try {
				await facade.addDataset("invalid", lack3, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject datasets with lack of column 4, professor", async function () {
			try {
				await facade.addDataset("invalid", lack4, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject datasets with lack of column 5, subject", async function () {
			try {
				await facade.addDataset("invalid", lack5, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject datasets with lack of column 6, year", async function () {
			try {
				await facade.addDataset("invalid", lack6, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject datasets with lack of column 7, avg", async function () {
			try {
				await facade.addDataset("invalid", lack7, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject datasets with lack of column 8, pass", async function () {
			try {
				await facade.addDataset("invalid", lack8, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject datasets with lack of column 9, fail", async function () {
			try {
				await facade.addDataset("invalid", lack9, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject datasets with lack of column 10, audit", async function () {
			try {
				await facade.addDataset("invalid", lack10, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject datasets with empty folder", async function () {
			try {
				await facade.addDataset("invalid", emptyFolder, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject datasets with invalid dir name", async function () {
			try {
				await facade.addDataset("invalid", dirWrong, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		// it's a strange folder with a valid file and other invalid files
		it("should successfully add a strange dataset", async function () {
			const result = await facade.addDataset("strange", strangeFolder, InsightDatasetKind.Sections);
			expect(result).to.deep.equal(["strange"]);
		});

		it("should successfully add a valid dataset", async function () {
			const result = await facade.addDataset("sections", subSections, InsightDatasetKind.Sections);
			expect(result).to.deep.equal(["sections"]);
		});
	});

	describe("AddDataset with kind: Room", function () {
		beforeEach(async function () {
			await clearDisk();
			facade = new InsightFacade();
		});

		it("should reject with an empty dataset id with Room", async function () {
			try {
				await facade.addDataset("", campus, InsightDatasetKind.Rooms);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject ids with underscore with Room", async function () {
			try {
				await facade.addDataset("invalid_id", campus, InsightDatasetKind.Rooms);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject ids with only whitespace with Room ", async function () {
			try {
				await facade.addDataset("  ", campus, InsightDatasetKind.Rooms);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject with duplicate dataset ids with Room", async function () {
			try {
				await facade.addDataset("campus", campus, InsightDatasetKind.Rooms);
				await facade.addDataset("campus", campus, InsightDatasetKind.Rooms);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject invalid dataset content with Room", async function () {
			try {
				await facade.addDataset("campus", "invalid", InsightDatasetKind.Rooms);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject invalid dataset content with null Room", async function () {
			try {
				await facade.addDataset("campus", null as any, InsightDatasetKind.Rooms);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject invalid dataset content with empty string Room", async function () {
			try {
				await facade.addDataset("campus", "", InsightDatasetKind.Rooms);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject mismatched dataset kind with Room", async function () {
			try {
				await facade.addDataset("campus", campus, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject mismatched dataset kind with Room 2", async function () {
			try {
				await facade.addDataset("sections", subSections, InsightDatasetKind.Rooms);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		// TODO
		it("should reject datasets with no index htm, id", async function () {
			try {
				await facade.addDataset("invalid", lackroom1, InsightDatasetKind.Rooms);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject datasets with no buildings-and-classrooms/", async function () {
			try {
				await facade.addDataset("invalid", lackroom2, InsightDatasetKind.Rooms);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject datasets with no discover/", async function () {
			try {
				await facade.addDataset("invalid", lackroom3, InsightDatasetKind.Rooms);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject datasets with room under buildings-and-classrooms/", async function () {
			try {
				await facade.addDataset("invalid", lackroom4, InsightDatasetKind.Rooms);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject datasets with only one invalid room under buildings-and-classrooms/", async function () {
			try {
				await facade.addDataset("invalid", lackroom5, InsightDatasetKind.Rooms);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject datasets with invalid type", async function () {
			try {
				await facade.addDataset("invalid", lacktype, InsightDatasetKind.Rooms);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should successfully add a valid dataset with Room", async function () {
			const result = await facade.addDataset("rooms", campus, InsightDatasetKind.Rooms);
			expect(result).to.deep.equal(["rooms"]);
			//const resultList = await facade.listDatasets();
			//expect(resultList).to.deep.equal({ id: "campus", kind: InsightDatasetKind.Rooms, numRows: 364 });
		});
	});

	describe("RemoveDataset", function () {
		beforeEach(async function () {
			await clearDisk();
			facade = new InsightFacade();
		});

		it("should reject empty dataset id", async function () {
			try {
				await facade.removeDataset("");
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject with an invalid dataset id with underscore", async function () {
			try {
				await facade.removeDataset("invalid_id");
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject with an invalid dataset id with only whitespace", async function () {
			try {
				await facade.removeDataset("  ");
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject removing a dataset that doesn't exist", async function () {
			try {
				await facade.removeDataset("nonexistent");
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceof(NotFoundError);
			}
		});

		it("should successfully remove a dataset", async function () {
			const preResult = await facade.listDatasets();
			expect(preResult).to.have.lengthOf(0);

			await facade.addDataset("cs404", subSections, InsightDatasetKind.Sections);

			const midResult = await facade.listDatasets();
			expect(midResult).to.have.lengthOf(1);

			const s = await facade.removeDataset("cs404");

			expect(s).to.equal("cs404");
			const postResult = await facade.listDatasets();
			expect(postResult).to.have.lengthOf(0);
		});
	});

	describe("ListDataset", function () {
		beforeEach(async function () {
			await clearDisk();
			facade = new InsightFacade();
		});

		it("should list empty dataset", async function () {
			const result = await facade.listDatasets();
			expect(result).to.have.lengthOf(0);
			expect(result).to.be.instanceof(Array);
		});

		it("should list one dataset", async function () {
			await facade.addDataset("total", sections, InsightDatasetKind.Sections);

			const result = await facade.listDatasets();
			expect(result).to.have.length(1);
			expect(result).to.deep.equal([
				{
					id: "total",
					kind: InsightDatasetKind.Sections,
					numRows: 64612,
				},
			]);
		});

		it("should list one dataset for sub", async function () {
			await facade.addDataset("sub", subSections, InsightDatasetKind.Sections);

			const result = await facade.listDatasets();
			expect(result).to.have.length(1);
			expect(result).to.deep.equal([
				{
					id: "sub",
					kind: InsightDatasetKind.Sections,
					numRows: 2,
				},
			]);
		});

		it("should list one dataset for sub2", async function () {
			await facade.addDataset("sub2", subSections2, InsightDatasetKind.Sections);

			const result = await facade.listDatasets();
			expect(result).to.have.length(1);
			expect(result).to.deep.equal([
				{
					id: "sub2",
					kind: InsightDatasetKind.Sections,
					numRows: 6,
				},
			]);
		});

		it("should list multiple datasets", async function () {
			await facade.addDataset("sub", subSections, InsightDatasetKind.Sections);
			await facade.addDataset("sub2", subSections2, InsightDatasetKind.Sections);

			const result = await facade.listDatasets();
			expect(result).to.deep.equal([
				{ id: "sub", kind: InsightDatasetKind.Sections, numRows: 2 },
				{ id: "sub2", kind: InsightDatasetKind.Sections, numRows: 6 },
			]);
		});

		it("test 1 combine (add, list, remove", async function () {
			await facade.addDataset("sub", subSections, InsightDatasetKind.Sections);
			const result1 = await facade.listDatasets();
			expect(result1).to.deep.equal([{ id: "sub", kind: InsightDatasetKind.Sections, numRows: 2 }]);

			await facade.addDataset("sub2", subSections2, InsightDatasetKind.Sections);

			const result2 = await facade.listDatasets();
			expect(result2).to.have.lengthOf(2);
			expect(result2).to.deep.equal([
				{ id: "sub", kind: InsightDatasetKind.Sections, numRows: 2 },
				{ id: "sub2", kind: InsightDatasetKind.Sections, numRows: 6 },
			]);

			const s = await facade.removeDataset("sub");

			expect(s).to.equal("sub");
			const result3 = await facade.listDatasets();
			expect(result3).to.have.lengthOf(1);
			expect(result3).to.deep.equal([{ id: "sub2", kind: InsightDatasetKind.Sections, numRows: 6 }]);
		});

		it("test 2 combine (add1234, remove4, add5, remove5, list, clearDisk(), add5", async function () {
			await facade.addDataset("sub", subSections, InsightDatasetKind.Sections);
			await facade.addDataset("sub2", subSections2, InsightDatasetKind.Sections);
			await facade.addDataset("sub3", subSections, InsightDatasetKind.Sections);
			await facade.addDataset("sub4", subSections2, InsightDatasetKind.Sections);

			const result1 = await facade.listDatasets();
			expect(result1).to.deep.equal([
				{ id: "sub", kind: InsightDatasetKind.Sections, numRows: 2 },
				{ id: "sub2", kind: InsightDatasetKind.Sections, numRows: 6 },
				{ id: "sub3", kind: InsightDatasetKind.Sections, numRows: 2 },
				{ id: "sub4", kind: InsightDatasetKind.Sections, numRows: 6 },
			]);

			const s1 = await facade.removeDataset("sub4");
			expect(s1).to.equal("sub4");

			const result2 = await facade.listDatasets();
			expect(result2).to.deep.equal([
				{ id: "sub", kind: InsightDatasetKind.Sections, numRows: 2 },
				{ id: "sub2", kind: InsightDatasetKind.Sections, numRows: 6 },
				{ id: "sub3", kind: InsightDatasetKind.Sections, numRows: 2 },
			]);

			await facade.addDataset("sub5", subSections, InsightDatasetKind.Sections);
			const result3 = await facade.listDatasets();
			expect(result3).to.deep.equal([
				{ id: "sub", kind: InsightDatasetKind.Sections, numRows: 2 },
				{ id: "sub2", kind: InsightDatasetKind.Sections, numRows: 6 },
				{ id: "sub3", kind: InsightDatasetKind.Sections, numRows: 2 },
				{ id: "sub5", kind: InsightDatasetKind.Sections, numRows: 2 },
			]);

			const s2 = await facade.removeDataset("sub5");
			expect(s2).to.equal("sub5");
			const result4 = await facade.listDatasets();
			expect(result4).to.deep.equal([
				{ id: "sub", kind: InsightDatasetKind.Sections, numRows: 2 },
				{ id: "sub2", kind: InsightDatasetKind.Sections, numRows: 6 },
				{ id: "sub3", kind: InsightDatasetKind.Sections, numRows: 2 },
			]);

			await clearDisk();
			facade = new InsightFacade();

			await facade.addDataset("sub5", subSections, InsightDatasetKind.Sections);
			const result5 = await facade.listDatasets();
			expect(result5).to.deep.equal([{ id: "sub5", kind: InsightDatasetKind.Sections, numRows: 2 }]);
		});

		// for dataset room
		it("Add one Room Dataset, one Section Dataset, ", async function () {
			await facade.addDataset("campus", campus, InsightDatasetKind.Rooms);
			const result1 = await facade.listDatasets();
			expect(result1).to.deep.equal([{ id: "campus", kind: InsightDatasetKind.Rooms, numRows: 364 }]);

			await facade.addDataset("sub", subSections, InsightDatasetKind.Sections);
			const result2 = await facade.listDatasets();

			expect(result2).to.deep.equal([
				{ id: "campus", kind: InsightDatasetKind.Rooms, numRows: 364 },
				{ id: "sub", kind: InsightDatasetKind.Sections, numRows: 2 },
			]);

			const s1 = await facade.removeDataset("campus");
			expect(s1).to.equal("campus");

			const result3 = await facade.listDatasets();
			expect(result3).to.deep.equal([{ id: "sub", kind: InsightDatasetKind.Sections, numRows: 2 }]);
		});
	});

	describe("PerformQuery", function () {
		/**
		 * Loads the TestQuery specified in the test name and asserts the behaviour of performQuery.
		 *
		 * Note: the 'this' parameter is automatically set by Mocha and contains information about the test.
		 */
		async function checkQuery(this: Mocha.Context): Promise<void> {
			if (!this.test) {
				throw new Error(
					"Invalid call to checkQuery." +
						"Usage: 'checkQuery' must be passed as the second parameter of Mocha's it(..) function." +
						"Do not invoke the function directly."
				);
			}
			// Destructuring assignment to reduce property accesses
			const { input, expected, errorExpected } = await loadTestQuery(this.test.title);
			let result: InsightResult[] = []; // dummy value before being reassigned
			try {
				result = await facade.performQuery(input);
				// await facade.performQuery(input);
			} catch (err) {
				if (!errorExpected) {
					expect.fail(`performQuery threw unexpected error: ${err}`);
				}
				// Error is expected and need to check the error message
				const errType = expected === "ResultTooLargeError" ? ResultTooLargeError : InsightError;
				expect(err).to.be.instanceof(errType);
				return;
			}
			if (errorExpected) {
				expect.fail(`performQuery resolved when it should have rejected with ${expected}`);
			}
			// No error expected and no error detected.
			expect(result).to.deep.members(expected);
		}

		before(async function () {
			facade = new InsightFacade();

			// Add the datasets to InsightFacade once.
			// Will *fail* if there is a problem reading ANY dataset.
			const loadDatasetPromises: Promise<string[]>[] = [
				facade.addDataset("sections", sections, InsightDatasetKind.Sections),
				facade.addDataset("rooms", campus, InsightDatasetKind.Rooms),
			];

			try {
				await Promise.all(loadDatasetPromises);
			} catch (err) {
				throw new Error(`In PerformQuery Before hook, dataset(s) failed to be added. \n${err}`);
			}
		});

		after(async function () {
			await clearDisk();
		});

		// Examples demonstrating how to test performQuery using the JSON Test Queries.
		// The relative path to the query file must be given in square brackets.
		it("[valid/simple.json] SELECT dept, avg WHERE avg > 97", checkQuery);
		it("[valid/complex.json] Complex example", checkQuery);
		it("[valid/q1.json] SELECT dept, avg WHERE avg > 100", checkQuery);
		it("[valid/complex2.json] Complex example2", checkQuery);
		it("[valid/q2.json] SELECT dept, avg WHERE avg < 60", checkQuery);
		it("[valid/complex3.json] Complex example3", checkQuery);
		it("[valid/simple2.json] SELECT dept, avg WHERE avg >= 97", checkQuery);
		it("[valid/complex4.json] Without IS", checkQuery);

		it("[invalid/invalid.json] Query missing WHERE", checkQuery);
		it("[invalid/invalid2.json] not json", checkQuery);
		it("[invalid/invalid3.json] missing where", checkQuery);
		it("[invalid/invalid4.json] invalid input", checkQuery);
		it("[invalid/invalid5.json] where must be object", checkQuery);
		it("[invalid/invalid6.json] options must be object", checkQuery);
		it("[invalid/invalid7.json] LT should only have 1 key, has 0", checkQuery);
		it("[invalid/invalid8.json] GT should only have 1 key, has 0", checkQuery);
		it("[invalid/invalid9.json] GT must be object", checkQuery);
		it("[invalid/invalid10.json] LT must be object", checkQuery);
		it("[invalid/invalid11.json] IS must be object", checkQuery);
		it("[invalid/invalid12.json] IS should only have 1 key, has 0", checkQuery);
		it("[invalid/invalid13.json] EQ should only have 1 key, has 0", checkQuery);
		it("[invalid/invalid14.json] EQ must be object", checkQuery);
		it("[invalid/invalid15.json] OR must be a non-empty array", checkQuery);
		it("[invalid/invalid16.json] OR must be a non-empty array2", checkQuery);
		it("[invalid/invalid17.json] AND must be a non-empty array", checkQuery);
		it("[invalid/invalid18.json] AND must be a non-empty array2", checkQuery);
		it("[invalid/invalid19.json] NOT should only have 1 key, has 0", checkQuery);
		it("[invalid/invalid20.json] NOT must be object", checkQuery);

		it("[invalid/iq1.json] invalid key", checkQuery);
		it("[invalid/iq2.json] Invalid key sections_nonexist", checkQuery);
		it("[invalid/iq3.json] wrong format with missing option", checkQuery);
		it("[invalid/iq4.json] query with ResultTooLargeError", checkQuery);
		it("[invalid/iq5.json] query with multiple datasets", checkQuery);
		it("[invalid/iq6.json] query with a dataset not added", checkQuery);
		it("[invalid/iq7.json] invalid key with -", checkQuery);
		it("[invalid/iq8.json] empty string for dataset", checkQuery);
		it("[invalid/iq9.json] invalid key _sections_avg", checkQuery);
		it("[invalid/iq10.json] excess keys in query", checkQuery);
		it("[invalid/iq11.json] invalid filter key", checkQuery);
		it("[invalid/iq12.json] invalid type of column key", checkQuery);
		it("[invalid/iq13.json] invalid key type in IS", checkQuery);
		it("[invalid/iq14.json] AND must be object", checkQuery);
		it("[invalid/iq15.json] EQ must be object", checkQuery);
		it("[invalid/iq16.json] AND must be object", checkQuery);
		it("[invalid/iq17.json] IS must be object", checkQuery);
		it("[invalid/iq18.json] invalid keys in OPTIONS", checkQuery);
		it("[invalid/iq19.json] ORDER key must be in columns", checkQuery);
		it("[invalid/iq20.json] invalid filter key: sections_avg", checkQuery);
		it("[invalid/iq21.json] invalid value type in LT", checkQuery);
		it("[invalid/iq22.json] invalid value type in LT2", checkQuery);
		it("[invalid/iq23.json] reference dataset can't be empty", checkQuery);
		it("[invalid/iq24.json] invalid key avg in GT", checkQuery);
		it("[invalid/iq25.json] invalid filter key: or", checkQuery);
		it("[invalid/iq26.json] invalid filter key: and", checkQuery);
		it("[invalid/iq27.json] invalid filter key: gt", checkQuery);
		it("[invalid/iq28.json] invalid filter key: is", checkQuery);
		it("[invalid/iq29.json] invalid filter key: lt", checkQuery);
		it("[invalid/iq30.json] invalid filter key: eq", checkQuery);
		it("[invalid/iq31.json] missing OPTIONS", checkQuery);
		it("[invalid/iq32.json] OPTIONS missing COLUMNS", checkQuery);
		it("[invalid/iq33.json] Invalid keys in OPTIONS", checkQuery);
		it("[invalid/iq34.json] invalid filter key: not", checkQuery);

		it("[wildcard/both.json] Both with asterisks", checkQuery);
		it("[wildcard/left.json] Left with asterisks", checkQuery);
		it("[wildcard/middle.json] Middle with asterisks", checkQuery);
		it("[wildcard/no.json] Without asterisks", checkQuery);
		it("[wildcard/only.json] Only asterisks", checkQuery);
		it("[wildcard/right.json] Right with asterisks", checkQuery);

		it("[valid/complex5.json] Complex 5 ", checkQuery);
		/*it(
			"[valid/validAllColumns.json] SELECT * WHERE avg > 90 AND year == 2015 AND dept == '*dhe' ORDER BY avg",
			checkQuery
		);
		it(
			"[valid/validAllColumns1.json] SELECT * WHERE avg > 90 AND year == 2015 AND dept == '*dhe' ORDER BY avg",
			checkQuery
		);
		it(
			"[valid/validAllColumnsNoIS.json] SELECT * WHERE avg > 90 AND year == 2015 AND dept == '*dhe' ORDER BY avg",
			checkQuery
		);
		it("[valid/validEQ.json] SELECT * WHERE avg > 90 AND year == 2015 AND dept == '*dhe' ORDER BY avg", checkQuery);
		it(
			"[valid/validAllColumnsGTEQ.json] SELECT * WHERE avg > 90 AND year == 2015 AND dept == '*dhe' ORDER BY avg",
			checkQuery
		);
		it(
			"[valid/validAllColumnsNoUUID.json] SELECT * WHERE avg > 90 AND year == 2015 AND dept == '*dhe' ORDER BY avg",
			checkQuery
		);*/

		// for dataset room
		it("[valid/validRoom1.json] valid room test 1", checkQuery);
		it("[valid/validRoom2.json] Full Room Dataset", checkQuery);
		it("[valid/validRoom3.json] valid room 3", checkQuery);
		it("[valid/validRoom4.json] valid room 4", checkQuery);
		it("[valid/validRoom5.json] valid room 5", checkQuery);
		it("[valid/validRoom6.json] valid room 6", checkQuery);
		it("[valid/validRoom7.json] valid room 7", checkQuery);
		it("[valid/validRoom8.json] valid room 8", checkQuery);
		it("[valid/validRoom9.json] valid room 9", checkQuery);
		it("[valid/validRoom10.json] valid room 10", checkQuery);
		it("[valid/validRoom11.json] valid room 11", checkQuery);
		it("[valid/validRoom12.json] valid room 12", checkQuery);
		it("[valid/validRoom13.json] valid room 13", checkQuery);
		it("[valid/validSection1.json] Full Section Dataset", checkQuery);

		it("[valid/validSectionWithTrans.json] valid sections with transformations", checkQuery);
		it("[valid/validSectionWithTrans2.json] valid sections with transformations", checkQuery);

		it("[invalid/room1.json] invalid key max in COLUMNS", checkQuery);
		it("[invalid/room2.json] Keys in COLUMNS must be in GROUP or APPLY when TRANSFORMATIONS is present", checkQuery);
		it("[invalid/room3.json] Invalid apply rule target key", checkQuery);
		it("[invalid/room4.json] cannot query more than one dataset", checkQuery);
		it("[invalid/room5.json] TRANSFORMATIONS missing GROUP", checkQuery);
		it("[invalid/room6.json] Duplicate APPLY key", checkQuery);
		it("[invalid/room7.json] Invalid key nonexist in COLUMNS", checkQuery);
		it("[invalid/room8.json] cannot query more than one dataset", checkQuery);
		it("[invalid/room9.json] All order keys must be in columns", checkQuery);
		it("[invalid/room10.json] Keys in COLUMNS must be in GROUP or APPLY when TRANSFORMATIONS is present", checkQuery);
		it("[invalid/room11.json] The result is too big.", checkQuery);
		it("[invalid/room12.json] multiple datasets", checkQuery);
	});
});
