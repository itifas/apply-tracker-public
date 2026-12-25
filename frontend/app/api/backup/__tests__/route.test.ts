import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

// In-memory stand-in for Prisma with two users. Fake data only.
type Row = Record<string, unknown> & { id: string };
const db = { applications: [] as Row[], reminders: [] as Row[], stepChanges: [] as Row[] };
let currentUser: string | null = "user_a";

const ownerOf = (reminder: Row) =>
	db.applications.find((app) => app.id === reminder.applicationId)?.userId;

vi.mock("@/lib/auth/server", () => ({
	getCurrentUserId: vi.fn(async () => currentUser),
}));

vi.mock("@/lib/db", () => ({
	prisma: {
		$transaction: vi.fn(async (operations: Array<() => unknown>) => {
			// Run in order; restore the snapshot if one fails (like a rollback).
			const snapshot = structuredClone(db);
			try {
				const results = [];
				for (const operation of operations) results.push(await operation());
				return results;
			} catch (error) {
				Object.assign(db, snapshot);
				throw error;
			}
		}),
		application: {
			findMany: vi.fn(async ({ where }: { where: { userId: string } }) =>
				db.applications.filter((app) => app.userId === where.userId),
			),
			deleteMany: ({ where }: { where: { userId: string } }) => () => {
				const before = db.applications.length;
				db.applications = db.applications.filter((app) => app.userId !== where.userId);
				db.stepChanges = db.stepChanges.filter(ownerOf); // Like the database's cascade.
				return { count: before - db.applications.length };
			},
			createMany: ({ data }: { data: Row[] }) => () => {
				db.applications.push(...data);
				return { count: data.length };
			},
		},
		stepChange: {
			findMany: vi.fn(async ({ where }: { where: { application: { userId: string } } }) =>
				db.stepChanges.filter((change) => ownerOf(change) === where.application.userId),
			),
			createMany: ({ data }: { data: Row[] }) => () => {
				db.stepChanges.push(...data);
				return { count: data.length };
			},
		},
		reminder: {
			findMany: vi.fn(async ({ where }: { where: { application: { userId: string } } }) =>
				db.reminders.filter((reminder) => ownerOf(reminder) === where.application.userId),
			),
			deleteMany: ({ where }: { where: { application: { userId: string } } }) => () => {
				const before = db.reminders.length;
				db.reminders = db.reminders.filter(
					(reminder) => ownerOf(reminder) !== where.application.userId,
				);
				return { count: before - db.reminders.length };
			},
			createMany: ({ data }: { data: Row[] }) => () => {
				db.reminders.push(...data);
				return { count: data.length };
			},
		},
	},
}));

const { GET, POST } = await import("@/app/api/backup/route");
const { prisma } = await import("@/lib/db");

function app(id: string, userId: string, company: string): Row {
	const date = new Date("2026-01-15T10:00:00.000Z");
	return {
		id,
		userId,
		company,
		roleTitle: "Developer",
		location: null,
		applicationLink: null,
		dateApplied: date,
		contactPerson: null,
		contactInfo: null,
		salary: null,
		step1Status: "Pending",
		step2Status: "Pending",
		step3Status: "Pending",
		finalStatus: "Applied",
		nextFollowUp: null,
		notes: null,
		source: null,
		jobDescription: null,
		interviewNotes: null,
		createdAt: date,
		updatedAt: date,
	};
}

function restore(body: string) {
	return POST(
		new NextRequest("http://localhost/api/backup", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body,
		}),
	);
}

describe("/api/backup", () => {
	beforeEach(() => {
		currentUser = "user_a";
		db.applications = [app("a1", "user_a", "Example Corp"), app("b1", "user_b", "Other Example")];
		db.reminders = [
			{ id: "r1", applicationId: "a1", reminderDate: new Date("2026-01-18"), reminderType: "FollowUp3Days", completed: false, createdAt: new Date("2026-01-15") },
			{ id: "r3", applicationId: "b1", reminderDate: new Date("2026-01-18"), reminderType: "FollowUp3Days", completed: false, createdAt: new Date("2026-01-15") },
		];
		db.stepChanges = ["a1", "b1"].map((applicationId) => ({
			id: `s-${applicationId}`, applicationId, step: 1, fromStatus: "Pending", toStatus: "Passed", changedAt: new Date("2026-01-20"),
		}));
	});

	it("backs up only the current user's data", async () => {
		const file = await (await GET()).json();
		expect(file.applications.map((a: { company: string }) => a.company)).toEqual(["Example Corp"]);
		expect(file.applications[0].reminders).toHaveLength(1);
	});

	it("restore replaces only the current user's data", async () => {
		const file = await (await GET()).json();
		db.applications.push(app("a2", "user_a", "Added after the backup"));

		const response = await restore(JSON.stringify(file));
		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ restoredApplications: 1, restoredReminders: 1 });

		const mine = db.applications.filter((a) => a.userId === "user_a");
		expect(mine.map((a) => a.company)).toEqual(["Example Corp"]);
		expect(mine[0].id).not.toBe("a1");
		expect(db.reminders.filter((r) => r.applicationId === mine[0].id)).toHaveLength(1);

		expect(db.stepChanges).toHaveLength(2);
		expect(db.stepChanges.find((s) => s.applicationId === mine[0].id)).toMatchObject({ step: 1, toStatus: "Passed" });

		// user_b untouched
		expect(db.stepChanges.find((s) => s.id === "s-b1")).toBeDefined();
		expect(db.applications.find((a) => a.id === "b1")?.company).toBe("Other Example");
		expect(db.reminders.find((r) => r.id === "r3")).toBeDefined();
	});

	it("changes nothing when the file is invalid", async () => {
		const before = structuredClone(db);
		for (const body of ["not json", "{}", JSON.stringify({ format: "apply-tracker-backup", version: 1, applications: [{ company: "" }] })]) {
			const response = await restore(body);
			expect(response.status).toBe(400);
		}
		expect(db).toEqual(before);
	});

	it("keeps the current data when saving fails halfway", async () => {
		const file = await (await GET()).json();
		const before = structuredClone(db);
		const createMany = vi
			.spyOn(prisma.reminder, "createMany")
			.mockImplementation((() => () => {
				throw new Error("database error");
			}) as never);
		await expect(restore(JSON.stringify(file))).rejects.toThrow("database error");
		createMany.mockRestore();
		expect(db).toEqual(before);
	});

	it("refuses when nobody is signed in", async () => {
		currentUser = null;
		expect((await GET()).status).toBe(401);
		expect((await restore("{}")).status).toBe(401);
	});
});
