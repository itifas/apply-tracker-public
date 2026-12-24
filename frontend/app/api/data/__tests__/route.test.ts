import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

// In-memory stand-in for Prisma with two users, so the test can check that
// only the signed-in user's rows go. Fake data only.
type App = { id: string; userId: string };
type Reminder = { id: string; applicationId: string };

const db = { applications: [] as App[], reminders: [] as Reminder[] };
let currentUser: string | null = "user_a";

function ownerOf(reminder: Reminder) {
	return db.applications.find((app) => app.id === reminder.applicationId)?.userId;
}

vi.mock("@/lib/auth/server", () => ({
	getCurrentUserId: vi.fn(async () => currentUser),
}));

vi.mock("@/lib/db", () => ({
	prisma: {
		$transaction: vi.fn(async (operations: Array<Promise<unknown>>) =>
			Promise.all(operations),
		),
		reminder: {
			deleteMany: vi.fn(
				async ({ where }: { where: { application: { userId: string } } }) => {
					const before = db.reminders.length;
					db.reminders = db.reminders.filter(
						(reminder) => ownerOf(reminder) !== where.application.userId,
					);
					return { count: before - db.reminders.length };
				},
			),
		},
		application: {
			deleteMany: vi.fn(async ({ where }: { where: { userId: string } }) => {
				const before = db.applications.length;
				db.applications = db.applications.filter(
					(app) => app.userId !== where.userId,
				);
				return { count: before - db.applications.length };
			}),
		},
	},
}));

const { DELETE } = await import("@/app/api/data/route");

function call(body: unknown) {
	return DELETE(
		new NextRequest("http://localhost/api/data", {
			method: "DELETE",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(body),
		}),
	);
}

describe("DELETE /api/data", () => {
	beforeEach(() => {
		currentUser = "user_a";
		db.applications = [
			{ id: "a1", userId: "user_a" },
			{ id: "a2", userId: "user_a" },
			{ id: "b1", userId: "user_b" },
		];
		db.reminders = [
			{ id: "r1", applicationId: "a1" },
			{ id: "r2", applicationId: "a2" },
			{ id: "r3", applicationId: "b1" },
		];
	});

	it("deletes only the current user's applications and reminders", async () => {
		const response = await call({ confirm: "DELETE" });
		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({
			deletedApplications: 2,
			deletedReminders: 2,
		});
		expect(db.applications).toEqual([{ id: "b1", userId: "user_b" }]);
		expect(db.reminders).toEqual([{ id: "r3", applicationId: "b1" }]);
	});

	it("deletes nothing without the confirmation word", async () => {
		for (const body of [{}, { confirm: "delete" }, { confirm: "yes" }, null]) {
			const response = await call(body);
			expect(response.status).toBe(400);
		}
		expect(db.applications).toHaveLength(3);
		expect(db.reminders).toHaveLength(3);
	});

	it("refuses when nobody is signed in", async () => {
		currentUser = null;
		const response = await call({ confirm: "DELETE" });
		expect(response.status).toBe(401);
		expect(db.applications).toHaveLength(3);
	});
});
