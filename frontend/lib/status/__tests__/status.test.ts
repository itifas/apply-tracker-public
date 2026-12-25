import type { Application } from "@prisma/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { toApplicationRecord } from "@/lib/mappers";
import { buildDashboardSummary } from "@/lib/reports";
import { computeFinalStatus } from "@/lib/status/status";

const applied = new Date(2026, 0, 1, 12);
// Saved on the day it was sent, so the stored status is Applied.
const saved = {
	id: "a1",
	company: "Example Corp",
	roleTitle: "Developer",
	dateApplied: applied,
	step1Status: "Pending",
	step2Status: "Pending",
	step3Status: "Pending",
	finalStatus: "Applied",
	createdAt: applied,
	updatedAt: applied,
} as Application;

describe("status as of today", () => {
	beforeEach(() => void vi.useFakeTimers());
	afterEach(() => void vi.useRealTimers());

	it("becomes No reply on day 30 without an edit", () => {
		vi.setSystemTime(new Date(2026, 0, 30, 12));
		expect(toApplicationRecord(saved).finalStatus).toBe("Applied");
		expect(buildDashboardSummary([saved], []).metrics.ghosted).toBe(0);

		vi.setSystemTime(new Date(2026, 0, 31, 12));
		expect(toApplicationRecord(saved).finalStatus).toBe("Ghosted");
		expect(buildDashboardSummary([saved], []).metrics.ghosted).toBe(1);
	});

	it("keeps answers whatever the date", () => {
		vi.setSystemTime(new Date(2027, 0, 1));
		expect(computeFinalStatus({ ...saved, step1Status: "Passed" })).toBe("Interviewing");
		expect(computeFinalStatus({ ...saved, step1Status: "Rejected" })).toBe("Rejected");
		expect(computeFinalStatus({ ...saved, step1Status: "Passed", step2Status: "Passed", step3Status: "Passed" })).toBe("OFFER");
	});
});
