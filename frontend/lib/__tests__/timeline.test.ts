import { describe, expect, it } from "vitest";
import { completion } from "@/lib/follow-ups";
import { planStepChanges } from "@/lib/step-history";
import { buildTimeline } from "@/lib/timeline";
import type { ApplicationDetails, ReminderRecord } from "@/types/application";

const now = new Date("2026-03-10T12:00:00.000Z");
const minutesAgo = (minutes: number) =>
	new Date(now.getTime() - minutes * 60_000);
const steps = (step1Status: string, step2Status = "Pending") =>
	({ step1Status, step2Status, step3Status: "Pending" }) as never;

describe("recording step changes", () => {
	it("records only the steps that changed", () => {
		expect(planStepChanges(steps("Passed"), steps("Passed", "Passed"), [], now)).toEqual({
			removeIds: [],
			add: [{ step: 2, fromStatus: "Pending", toStatus: "Passed", changedAt: now }],
		});
		expect(planStepChanges(steps("Passed"), steps("Passed"), [], now).add).toEqual([]);
	});

	const recent = [
		{ id: "x", step: 1, fromStatus: "Pending" as const, changedAt: minutesAgo(2) },
	];

	it("forgets a change that is undone right away", () => {
		expect(planStepChanges(steps("Rejected"), steps("Pending"), recent, now)).toEqual({
			removeIds: ["x"],
			add: [],
		});
	});

	it("replaces a change that is corrected right away", () => {
		expect(planStepChanges(steps("Rejected"), steps("Passed"), recent, now)).toEqual({
			removeIds: ["x"],
			add: [{ step: 1, fromStatus: "Pending", toStatus: "Passed", changedAt: now }],
		});
	});

	it("keeps older changes", () => {
		const old = [{ ...recent[0], changedAt: minutesAgo(60) }];
		expect(planStepChanges(steps("Passed"), steps("Pending"), old, now)).toEqual({
			removeIds: [],
			add: [{ step: 1, fromStatus: "Passed", toStatus: "Pending", changedAt: now }],
		});
	});
});

describe("marking a follow-up done", () => {
	it("saves the moment once and clears it when reopened", () => {
		const first = completion({ completed: false, completedAt: null }, true, now);
		expect(first).toEqual({ completed: true, completedAt: now });
		expect(completion(first, true, new Date())).toEqual(first);
		expect(completion(first, false)).toEqual({ completed: false, completedAt: null });
	});
});

describe("timeline", () => {
	it("lists changes, done follow-ups and the day applied, newest first", () => {
		const application = {
			dateApplied: "2026-03-01T00:00:00.000Z",
			step1Status: "Passed",
			step2Status: "Rejected",
			step3Status: "Pending",
			// Step 1 passed before the app kept a history.
			stepChanges: [
				{ id: "s", step: 2, fromStatus: "Pending", toStatus: "Rejected", changedAt: "2026-03-08T10:00:00.000Z" },
			],
		} as ApplicationDetails;
		const reminders = [
			{ id: "r", reminderType: "FollowUp7Days", completed: true, completedAt: "2026-03-09T10:00:00.000Z" },
			{ id: "open", reminderType: "Custom", completed: false, completedAt: null },
		] as ReminderRecord[];

		expect(
			buildTimeline(application, reminders).map(({ text, date }) => [text, date]),
		).toEqual([
			["1-week follow-up done", "2026-03-09T10:00:00.000Z"],
			["Interview rejected", "2026-03-08T10:00:00.000Z"],
			["Screen passed", null],
			["Applied", "2026-03-01T00:00:00.000Z"],
		]);
	});
});
