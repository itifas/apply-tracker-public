import { ReminderType, type Application } from "@prisma/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { planCSVImport } from "@/lib/csv-import";
import { missingFollowUps } from "@/lib/follow-ups";
import { getDaysSinceApply } from "@/lib/status/status";
import { formatDate } from "@/lib/utils/date";
import { buildReminderICS } from "@/services/calendar/ics";

// The browser versions run in the person's own time zone.
const realZone = process.env.TZ;
afterEach(() => {
	vi.useRealTimers();
	if (realZone === undefined) {
		delete process.env.TZ;
	} else {
		process.env.TZ = realZone;
	}
});

const application = (dateApplied: string) =>
	({
		id: "a",
		company: "Example",
		roleTitle: "Developer",
		dateApplied: new Date(dateApplied),
		step1Status: "Pending",
		step2Status: "Pending",
		step3Status: "Pending",
	}) as Application;

describe.each(["Asia/Nicosia", "America/Los_Angeles", "UTC"])("in %s", (zone) => {
	it("plans follow-ups on the right day when the clocks change", () => {
		process.env.TZ = zone;
		// The clocks go forward on March 8 in the US and March 29 in Europe 2026.
		for (const applied of ["2026-03-06", "2026-03-27"]) {
			vi.setSystemTime(`${applied}T12:00:00Z`);
			const [first] = missingFollowUps([application(applied)], []);
			const day = Number(applied.slice(8)) + 3;
			expect(first.reminderDate.toISOString()).toBe(
				`2026-03-${String(day).padStart(2, "0")}T00:00:00.000Z`,
			);
		}
	});

	it("doesn't plan follow-ups before the person's own today", () => {
		process.env.TZ = zone;
		vi.setSystemTime(new Date(2026, 5, 4, 0, 30));
		const days = missingFollowUps([application("2026-05-31")], []).map(
			(item) => item.reminderType,
		);
		expect(days).not.toContain(ReminderType.FollowUp3Days);
		expect(days).toContain(ReminderType.FollowUp7Days);
	});

	it.each(["2026-12-05", "2026/12/05", "5 Dec 2026", "12/05/2026"])(
		"imports %s as that day",
		(value) => {
			process.env.TZ = zone;
			const plan = planCSVImport(
				`company,roleTitle,dateApplied\nExample,Developer,${value}`,
				[],
			);
			expect(
				plan.ok && plan.applications[0].application.dateApplied.toISOString(),
			).toBe("2026-12-05T00:00:00.000Z");
		},
	);

	it("puts follow-ups on the right day in the calendar file", () => {
		process.env.TZ = zone;
		const ics = buildReminderICS([
			{
				id: "r",
				reminderDate: new Date("2026-12-05T00:00:00Z"),
				reminderType: "Custom",
				application: { ...application("2026-12-01"), finalStatus: "Applied" },
			},
		]);
		expect(ics).toContain("DTSTART;VALUE=DATE:20261205");
		expect(ics.replace(/\r\n /g, "")).toContain("Application Date: 2026-12-01");
	});

	it("counts the days since applying in whole calendar days", () => {
		process.env.TZ = zone;
		const today = new Date();
		const applied = new Date(
			Date.UTC(today.getFullYear(), today.getMonth(), today.getDate() - 30),
		);
		expect(getDaysSinceApply(applied)).toBe(30);
	});
});

describe("dates saved by older versions", () => {
	it("shows midnight in the person's own time zone as that day", () => {
		// Imported in Cyprus, in winter and in summer time.
		expect(formatDate("2026-12-04T22:00:00.000Z")).toBe("Dec 5, 2026");
		expect(formatDate("2026-07-04T21:00:00.000Z")).toBe("Jul 5, 2026");
		// A usual follow-up planned across the start of summer time.
		expect(formatDate("2026-03-29T23:00:00.000Z")).toBe("Mar 30, 2026");
		// Imported in California.
		expect(formatDate("2026-12-05T08:00:00.000Z")).toBe("Dec 5, 2026");
	});

	it("keeps the day of a date with a time", () => {
		expect(formatDate("2026-12-05T18:23:45.123Z")).toBe("Dec 5, 2026");
	});
});
