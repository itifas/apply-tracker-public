import { beforeEach, describe, expect, it } from "vitest";
import { handleDemoRequest } from "@/lib/demo/api";
import { loadDB, resetDB } from "@/lib/demo/store";

// The web demo and the desktop app have no server: lib/demo/api.ts answers
// /api/* in the browser. These tests run its CSV export and import.

async function request(method: string, path: string, body = {}) {
	return handleDemoRequest(method, path, new URLSearchParams(), body);
}

describe("demo and desktop CSV", () => {
	beforeEach(() => resetDB());

	it("re-importing an export adds nothing", async () => {
		const before = loadDB().applications.length;
		const csv = await (await request("GET", "/api/export/csv")).text();
		const response = await request("POST", "/api/import/csv", { csvData: csv });
		const summary = await response.json();
		expect(summary).toMatchObject({ created: 0, duplicates: before, errors: [] });
		expect(loadDB().applications).toHaveLength(before);
	});

	it("imports multi-line quoted notes into an empty tracker", async () => {
		const csv = await (await request("GET", "/api/export/csv")).text();
		const pairs = () =>
			loadDB()
				.applications.map((app) => `${app.company}|${app.roleTitle}|${app.notes}`)
				.sort();
		const original = pairs();
		loadDB().applications = [];

		const summary = await (
			await request("POST", "/api/import/csv", { csvData: csv })
		).json();
		expect(summary.created).toBe(original.length);
		expect(pairs()).toEqual(original);
	});

	it("imports a note with a line break and a formula-looking value", async () => {
		loadDB().applications = [];
		const csv =
			'company,roleTitle,dateApplied,notes,salary\r\nExample Corp,Dev,2026-02-01,"first line\r\nsecond, line","-5"\r\n';
		const summary = await (
			await request("POST", "/api/import/csv", { csvData: csv })
		).json();
		expect(summary).toMatchObject({ created: 1, skipped: 0 });
		const [app] = loadDB().applications;
		expect(app.notes).toBe("first line\r\nsecond, line");
		expect(app.salary).toBe("-5");

		const exported = await (await request("GET", "/api/export/csv")).text();
		expect(exported).toContain('"first line\r\nsecond, line"');
		expect(exported).toContain("'-5");
	});

	it("returns an error message for an oversized paste", async () => {
		const response = await request("POST", "/api/import/csv", {
			csvData: "company\n" + "x".repeat(1024 * 1024 + 1),
		});
		expect(response.status).toBe(413);
		expect((await response.json()).error).toMatch(/too large/);
	});
});
