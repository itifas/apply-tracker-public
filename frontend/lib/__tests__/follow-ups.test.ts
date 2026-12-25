import type { Application, Reminder } from "@prisma/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { groupFollowUps, missingFollowUps } from "@/lib/follow-ups";

const now = new Date(2026, 2, 10, 12);

function app(id: string, dateApplied: string, changes = {}) {
	return {
		id,
		dateApplied: new Date(dateApplied),
		step1Status: "Pending",
		step2Status: "Pending",
		step3Status: "Pending",
		...changes,
	} as Application;
}

const added = (applications: Application[], existing: Partial<Reminder>[] = []) =>
	missingFollowUps(applications, existing as Reminder[], now).map((item) => item.id);

describe("the usual follow-ups", () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vi.setSystemTime(now);
	});
	afterEach(() => vi.useRealTimers());

	it("are 3, 7, 14 and 30 days after applying", () => {
		const items = missingFollowUps([app("a", "2026-03-09")], [], now);
		expect(
			items.map((item) => item.reminderDate.toISOString().slice(0, 10)),
		).toEqual(["2026-03-12", "2026-03-16", "2026-03-23", "2026-04-08"]);
	});

	it("skip dates in the past, but not today", () => {
		expect(added([app("a", "2026-03-03")])).toEqual([
			"a-FollowUp7Days",
			"a-FollowUp14Days",
			"a-Ghosted30Days",
		]);
	});

	it("skip applications that ended or got no reply", () => {
		expect(
			added([
				app("rejected", "2026-03-09", { step1Status: "Rejected" }),
				app("offer", "2026-03-09", {
					step1Status: "Passed",
					step2Status: "Passed",
					step3Status: "Passed",
				}),
				app("silent", "2026-01-01"),
			]),
		).toEqual([]);
	});

	it("leave the ones that exist alone, also after a restore or an edit", () => {
		expect(
			added(
				[app("a", "2026-03-09")],
				[
					// Restored from a backup: a new id, the same kind.
					{ id: "new", applicationId: "a", reminderType: "FollowUp3Days" },
					// The kind was changed by hand.
					{ id: "a-FollowUp7Days", applicationId: "a", reminderType: "Custom" },
				],
			),
		).toEqual(["a-FollowUp14Days", "a-Ghosted30Days"]);
	});
});

describe("groups on the Follow-ups page", () => {
	const item = (reminderDate: string, completed = false) => ({
		reminderDate: `${reminderDate}T00:00:00.000Z`,
		completed,
	});

	it("go by calendar day", () => {
		const groups = groupFollowUps(
			[
				item("2026-03-01", true),
				item("2026-03-02", true),
				item("2026-03-09"),
				item("2026-03-10"),
				item("2026-03-11"),
				item("2026-03-12"),
			],
			now,
		);
		expect(groups).toEqual({
			overdue: [item("2026-03-09")],
			today: [item("2026-03-10")],
			tomorrow: [item("2026-03-11")],
			later: [item("2026-03-12")],
			done: [item("2026-03-02", true), item("2026-03-01", true)],
		});
	});
});
