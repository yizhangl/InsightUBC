import { expect } from "chai";
import request from "supertest";
import { StatusCodes } from "http-status-codes";
import { Log } from "@ubccpsc310/project-support";
import Server from "../../src/rest/Server";
import fs from "fs-extra";

const port = 3000;
const server = new Server(port);

describe("Facade C3", function () {
	before(async function () {
		// TODO: start server here once and handle errors properly
		try {
			await server.start();
		} catch (err) {
			Log.error(err);
			expect.fail("Server failed to start");
		}
	});

	after(async function () {
		// TODO: stop server here once!
		try {
			await server.stop();
		} catch (err) {
			Log.error(err);
			expect.fail("Server failed to stop");
		}
	});

	beforeEach(function () {
		// might want to add some process logging here to keep track of what is going on
		Log.info("Executing test case...");
	});

	afterEach(function () {
		// might want to add some process logging here to keep track of what is going on
		Log.info("Finished test case.");
	});

	// Sample on how to format PUT requests
	it("PUT test for courses dataset", async function () {
		const SERVER_URL = "http://localhost:" + port;
		const ENDPOINT_URL = "/dataset/sections/sections";
		const ZIP_FILE_DATA = "test/resources/archives/pair.zip";
		try {
			const zipBuffer = await fs.readFile(ZIP_FILE_DATA);
			const res = await request(SERVER_URL).put(ENDPOINT_URL).set("Content-Type", "application/zip").send(zipBuffer);
			expect(res.status).to.be.equal(StatusCodes.OK);
			expect(res.body).to.have.property("result").that.deep.equals(["sections"]);
			Log.info(res.body);
		} catch (err) {
			Log.error(err);
			expect.fail();
		}
	});

	// The other endpoints work similarly. You should be able to find all instructions in the supertest documentation
});
