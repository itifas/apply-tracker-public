import type { Application } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { MAX_IMPORT_ROWS, planCSVImport } from "@/lib/csv-import";
import { buildApplicationsCSV } from "@/lib/reports";

// Fake data only.
function application(overrides: Partial<Application> = {}): Application {
	const date = new Date("2026-01-15T10:00:00.000Z");
	return {
		id: "fake_id_1",
		userId: "user_a",
		company: "Example Corp",
		roleTitle: "Junior Developer",
		location: "Athens, Greece",
		applicationLink: "https://jobs.example.com/1",
		dateApplied: date,
		contactPerson: "Jane Doe",
		contactInfo: "jane.doe@example.com",
		salary: "20,000 - 25,000 EUR",
		step1Status: "Passed",
		step2Status: "Pending",
		step3Status: "Pending",
		finalStatus: "Interviewing",
		nextFollowUp: new Date("2026-01-22T00:00:00.000Z"),
		notes: 'Said "we will call you".\r\nSecond line, with a comma\nThird line',
		source: "LinkedIn",
		jobDescription: "- Tests\n- Reviews, \"small\" ones\n\n" + "x".repeat(20_000),
		interviewNotes: "=1+1 on the whiteboard",
		createdAt: date,
		updatedAt: date,
		...overrides,
	} as Application;
}

const header =
	"company,roleTitle,dateApplied,location,applicationLink,step1Status,notes";

describe("export then import", () => {
	it("gives back the same applications", () => {
		const apps = [
			application(),
			application({
				id: "fake_id_2",
				company: "Παράδειγμα Α.Ε.",
				roleTitle: "Μηχανικός Λογισμικού",
				location: null,
				applicationLink: null,
				salary: "-5%",
				contactPerson: "=HYPERLINK(\"https://evil.example.com\")",
				nextFollowUp: null,
				notes: null,
				jobDescription: null,
				interviewNotes: null,
				step1Status: "Rejected",
			}),
		];
		const csv = buildApplicationsCSV(apps);
		expect(csv.startsWith("\uFEFF")).toBe(true);
		expect(csv).toContain("\r\n");
		expect(csv).toContain("'=HYPERLINK");

		const plan = planCSVImport(csv, []);
		expect(plan.ok).toBe(true);
		if (!plan.ok) return;
		expect(plan.summary.errors).toEqual([]);
		expect(plan.applications.map((entry) => entry.application)).toEqual(
			apps.map((app) => ({
				company: app.company,
				roleTitle: app.roleTitle,
				location: app.location,
				applicationLink: app.applicationLink,
				dateApplied: app.dateApplied,
				contactPerson: app.contactPerson,
				contactInfo: app.contactInfo,
				salary: app.salary,
				step1Status: app.step1Status,
				step2Status: app.step2Status,
				step3Status: app.step3Status,
				nextFollowUp: app.nextFollowUp,
				notes: app.notes,
				source: app.source,
				jobDescription: app.jobDescription,
				interviewNotes: app.interviewNotes,
			})),
		);
	});

	it("skips applications that are already in the tracker", () => {
		const existing = [application()];
		const plan = planCSVImport(buildApplicationsCSV(existing), existing);
		expect(plan.ok && plan.applications).toEqual([]);
		expect(plan.ok && plan.summary).toMatchObject({
			skipped: 1,
			duplicates: 1,
			errors: [],
		});
	});

	it("exports a live final status", () => {
		const old = application({
			dateApplied: new Date("2020-01-01T00:00:00.000Z"),
			step1Status: "Pending",
			finalStatus: "Applied",
		});
		expect(buildApplicationsCSV([old])).toContain(",Ghosted,");
	});
});

describe("planCSVImport", () => {
	it("skips duplicates inside the same file, ignoring case", () => {
		const csv = `${header}\nAcme,Dev,2026-02-01\nACME,dev,2026-02-01T18:00:00Z\n`;
		const plan = planCSVImport(csv, []);
		expect(plan.ok && plan.applications.length).toBe(1);
		expect(plan.ok && plan.summary.duplicates).toBe(1);
	});

	it("reports invalid rows with their line numbers and keeps the rest", () => {
		const csv = [
			header,
			",Dev,2026-02-01",
			"Acme,Dev,not a date",
			'Acme,Dev,2026-02-01,,javascript:alert(1),,"two',
			'lines"',
			"Acme,Designer,2026-02-02,,,Passed,",
		].join("\n");
		const plan = planCSVImport(csv, []);
		expect(plan.ok).toBe(true);
		if (!plan.ok) return;
		expect(plan.applications).toHaveLength(1);
		expect(plan.applications[0].lineNumber).toBe(6);
		expect(plan.applications[0].application.step1Status).toBe("Passed");
		expect(plan.summary.skipped).toBe(3);
		expect(plan.summary.errors.map((error) => error.lineNumber)).toEqual([2, 3, 4]);
		expect(plan.summary.errors[0].reason).toMatch(/company is required/);
		expect(plan.summary.errors[1].reason).toMatch(/dateApplied is not a valid date/);
		expect(plan.summary.errors[2].reason).toMatch(/applicationLink must be a web address/);
	});

	it("treats unknown step statuses as Pending", () => {
		const plan = planCSVImport(`${header}\nAcme,Dev,2026-02-01,,,Maybe,\n`, []);
		expect(plan.ok && plan.applications[0].application.step1Status).toBe("Pending");
	});

	it("refuses files with too many rows", () => {
		const rows = Array.from(
			{ length: MAX_IMPORT_ROWS + 1 },
			(_, i) => `Acme,Role ${i},2026-02-01`,
		);
		const plan = planCSVImport([header, ...rows].join("\n"), []);
		expect(plan.ok).toBe(false);
	});

	it("refuses files over 1 MB", () => {
		const plan = planCSVImport(`${header}\n${"x".repeat(1024 * 1024)}`, []);
		expect(plan).toEqual({ ok: false, error: expect.stringMatching(/1 MB/) });
	});
});
