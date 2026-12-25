import { describe, expect, it } from "vitest";
import {
	countByMonth,
	countByStage,
	countByStatus,
	hasReply,
	percent,
} from "@/lib/analytics";
import type { ApplicationRecord } from "@/types/application";

const now = new Date(2026, 2, 10);

function app(dateApplied: string, steps = "Pending Pending Pending", finalStatus = "Applied") {
	const [step1Status, step2Status, step3Status] = steps.split(" ");
	return {
		dateApplied: `${dateApplied}T00:00:00.000Z`,
		step1Status,
		step2Status,
		step3Status,
		finalStatus,
	} as ApplicationRecord;
}

describe("applications per month", () => {
	const counts = (dates: string[]) =>
		countByMonth(dates.map((date) => app(date)), now).map((month) => month.count);

	it("keeps empty months between two busy ones", () => {
		expect(
			counts(["2025-08-31", "2025-08-01", "2026-01-01", "2026-03-01"]),
		).toEqual([2, 0, 0, 0, 0, 1, 0, 1]);
	});

	it("shows at least 6 and at most 12 months, and nothing without data", () => {
		expect(counts(["2026-03-01"])).toEqual([0, 0, 0, 0, 0, 1]);
		expect(counts(["2020-01-01", "2025-04-01"])).toHaveLength(12);
		expect(counts(["2020-01-01"])).toEqual([]);
	});
});

describe("how far applications got", () => {
	const applications = [
		app("2026-03-01"),
		app("2026-03-01", "Passed Rejected Pending", "Rejected"),
		app("2026-03-01", "Passed Passed Passed", "OFFER"),
		app("2026-03-01", "Rejected Pending Pending", "Rejected"),
	];

	it("counts everyone who reached a stage, also when it ended later", () => {
		expect(countByStage(applications).map((stage) => stage.count)).toEqual([
			4, 2, 1, 1,
		]);
	});

	it("counts a rejection as a reply", () => {
		expect(applications.filter(hasReply)).toHaveLength(3);
	});

	it("lists every status with its plain name", () => {
		expect(countByStatus(applications)).toContainEqual({
			status: "Ghosted",
			label: "No reply",
			count: 0,
		});
	});

	it("doesn't divide by zero", () => {
		expect(percent(0, 0)).toBe(0);
	});
});
