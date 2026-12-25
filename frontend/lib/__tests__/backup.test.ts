import type { Application, Reminder, StepChange } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { buildBackup, parseBackup, toTrackerData } from "@/lib/backup";

// Fake data only.
const created = new Date("2026-01-15T10:00:00.000Z");
const apps: Application[] = [
	{
		id: "a1",
		userId: "user_a",
		company: "Example Corp",
		roleTitle: "Junior Developer",
		location: "Athens, Greece",
		applicationLink: "https://jobs.example.com/1",
		dateApplied: created,
		contactPerson: "Jane Doe",
		contactInfo: "jane.doe@example.com",
		salary: null,
		step1Status: "Passed",
		step2Status: "Pending",
		step3Status: "Pending",
		finalStatus: "Interviewing",
		nextFollowUp: new Date("2026-01-22T00:00:00.000Z"),
		notes: "Line one\nline two, with \"quotes\"",
		source: "LinkedIn",
		jobDescription: "First line\n\nThird line",
		interviewNotes: "Asked about tests",
		createdAt: created,
		updatedAt: new Date("2026-01-16T10:00:00.000Z"),
	},
	{
		id: "a2",
		userId: "user_a",
		company: "Παράδειγμα Α.Ε.",
		roleTitle: "Μηχανικός Λογισμικού",
		location: null,
		applicationLink: null,
		dateApplied: new Date("2026-02-01T00:00:00.000Z"),
		contactPerson: null,
		contactInfo: null,
		salary: "=1+1",
		step1Status: "Rejected",
		step2Status: "Pending",
		step3Status: "Pending",
		finalStatus: "Rejected",
		nextFollowUp: null,
		notes: null,
		source: null,
		jobDescription: null,
		interviewNotes: null,
		createdAt: created,
		updatedAt: created,
	},
];
const reminders: Reminder[] = [
	{
		id: "r1",
		applicationId: "a1",
		reminderDate: new Date("2026-01-18T00:00:00.000Z"),
		reminderType: "FollowUp3Days",
		completed: true,
		completedAt: new Date("2026-01-19T09:30:00.000Z"),
		createdAt: created,
	},
	{
		id: "r2",
		applicationId: "a1",
		reminderDate: new Date("2026-01-22T00:00:00.000Z"),
		reminderType: "FollowUp7Days",
		completed: false,
		completedAt: null,
		createdAt: created,
	},
];

const stepChanges: StepChange[] = [
	{
		id: "s1",
		applicationId: "a1",
		step: 1,
		fromStatus: "Pending",
		toStatus: "Passed",
		changedAt: new Date("2026-01-16T10:00:00.000Z"),
	},
];
const data = { applications: apps, reminders, stepChanges };

// What a restore should give back: everything except ids and owner.
function strip(app: Application) {
	const rest: Partial<Application> = { ...app };
	delete rest.id;
	delete rest.userId;
	return rest;
}

describe("backup file", () => {
	it("round-trips applications and reminders through JSON", () => {
		const file = JSON.parse(JSON.stringify(buildBackup(data)));
		const plan = parseBackup(file);
		expect(plan.ok).toBe(true);
		if (!plan.ok) return;
		expect(plan.reminderCount).toBe(2);
		const restored = plan.applications.map((app) => {
			const copy: Partial<typeof app> = { ...app };
			delete copy.reminders;
			delete copy.stepChanges;
			return copy;
		});
		expect(restored).toEqual(apps.map(strip));
		expect(plan.applications[0].reminders).toEqual(
			reminders.map(({ reminderDate, reminderType, completed, completedAt, createdAt }) => ({
				reminderDate,
				reminderType,
				completed,
				completedAt,
				createdAt,
			})),
		);
		expect(plan.applications[1].reminders).toEqual([]);

		let next = 0;
		const rows = toTrackerData(plan.applications, "user_b", () => `new${++next}`);
		expect(rows.stepChanges).toEqual([
			{ ...stepChanges[0], id: expect.stringMatching(/^new/), applicationId: rows.applications[0].id },
		]);
		expect(rows.applications.every((app) => app.userId === "user_b")).toBe(true);
	});

	it("restores files made before the timeline existed", () => {
		const file = JSON.parse(JSON.stringify(buildBackup(data)));
		for (const app of file.applications) {
			delete app.stepChanges;
			for (const reminder of app.reminders) delete reminder.completedAt;
		}
		const plan = parseBackup(file);
		expect(plan.ok && plan.applications[0].stepChanges).toEqual([]);
		expect(plan.ok && plan.applications[0].reminders[0]).toMatchObject({
			completed: true,
			completedAt: null,
		});
	});

	it("leaves ids and the owner out of the file", () => {
		const text = JSON.stringify(buildBackup(data));
		expect(text).not.toContain("user_a");
		expect(text).not.toContain('"a1"');
	});

	it("rejects files that aren't backups", () => {
		for (const input of [null, "text", [], {}, { format: "something-else" }]) {
			const plan = parseBackup(input);
			expect(plan).toEqual({ ok: false, error: expect.stringMatching(/isn't an Apply Tracker backup/) });
		}
	});

	it("rejects other versions", () => {
		const file = { ...buildBackup(data), version: 2 };
		expect(parseBackup(file)).toEqual({
			ok: false,
			error: expect.stringMatching(/different version/),
		});
	});

	it("rejects a damaged file and says where", () => {
		const file = JSON.parse(JSON.stringify(buildBackup(data)));
		file.applications[1].dateApplied = "not a date";
		const plan = parseBackup(file);
		expect(plan.ok).toBe(false);
		expect(!plan.ok && plan.error).toMatch(/applications #2 dateApplied/);
	});

	it("works out the final status again instead of trusting the file", () => {
		const file = JSON.parse(JSON.stringify(buildBackup(data)));
		file.applications[1].finalStatus = "OFFER";
		const plan = parseBackup(file);
		expect(plan.ok && plan.applications[1].finalStatus).toBe("Rejected");
	});

	it("restores anything the app can save, such as very long notes", () => {
		const long = { ...apps[0], notes: "x".repeat(200_000), company: "c".repeat(500) };
		const many = Array.from({ length: 150 }, (_, i) => ({ ...reminders[0], id: `r${i}` }));
		const plan = parseBackup(JSON.parse(JSON.stringify(buildBackup({ applications: [long], reminders: many, stepChanges: [] }))));
		expect(plan.ok && plan.applications[0].notes?.length).toBe(200_000);
		expect(plan.ok && plan.reminderCount).toBe(150);
	});
});
