import { beforeEach, describe, expect, it } from "vitest";
import { handleDemoRequest } from "@/lib/demo/api";
import { loadDB, resetDB } from "@/lib/demo/store";

// Web demo and desktop app: lib/demo/api.ts answers /api/backup in the browser.
const call = (method: string, body: Record<string, unknown> = {}) =>
	handleDemoRequest(method, "/api/backup", new URLSearchParams(), body);

const snapshot = () =>
	loadDB()
		.applications.map((app) => {
			const reminders = loadDB()
				.reminders.filter((r) => r.applicationId === app.id)
				.map((r) => `${r.reminderType}:${r.completed}:${r.reminderDate.toISOString()}`)
				.sort();
			return JSON.stringify([app.company, app.roleTitle, app.notes, app.dateApplied, reminders]);
		})
		.sort();

describe("demo and desktop backup", () => {
	beforeEach(() => resetDB());

	it("restoring a backup gives back the same applications and follow-ups", async () => {
		const before = snapshot();
		const file = await (await call("GET")).json();

		loadDB().applications = [];
		loadDB().reminders = [];
		const response = await call("POST", file);
		expect(response.status).toBe(200);
		expect(snapshot()).toEqual(before);
	});

	it("keeps the current data when the file is invalid", async () => {
		const before = snapshot();
		const response = await call("POST", { format: "apply-tracker-backup", version: 1, applications: "nope" });
		expect(response.status).toBe(400);
		expect(snapshot()).toEqual(before);
	});
});
