import { beforeEach, describe, expect, it } from "vitest";
import { handleDemoRequest } from "@/lib/demo/api";
import { loadDB, resetDB } from "@/lib/demo/store";

// Web demo and desktop app: lib/demo/api.ts answers /api/data in the browser.
function deleteAll(body: Record<string, unknown>) {
	return handleDemoRequest("DELETE", "/api/data", new URLSearchParams(), body);
}

describe("demo and desktop: delete all data", () => {
	beforeEach(() => resetDB());

	it("empties the tracker after confirmation", async () => {
		const { applications, reminders } = loadDB();
		expect(applications.length).toBeGreaterThan(0);
		const response = await deleteAll({ confirm: "DELETE" });
		expect(await response.json()).toEqual({
			deletedApplications: applications.length,
			deletedReminders: reminders.length,
		});
		expect(loadDB().applications).toEqual([]);
		expect(loadDB().reminders).toEqual([]);
	});

	it("keeps everything without the confirmation word", async () => {
		const count = loadDB().applications.length;
		const response = await deleteAll({ confirm: "nope" });
		expect(response.status).toBe(400);
		expect(loadDB().applications).toHaveLength(count);
	});
});
