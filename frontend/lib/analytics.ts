import { FinalStatus, StepStatus } from "@prisma/client";
import { addMonths, format, startOfMonth } from "date-fns";
import { STATUS_LABELS } from "@/lib/labels";
import { toDay } from "@/lib/utils/date";
import type { ApplicationRecord } from "@/types/application";

const MAX_MONTHS = 12;

export const percent = (part: number, total: number) =>
	total === 0 ? 0 : Math.round((part / total) * 100);

/** A company replied once any step was passed or rejected. */
export function hasReply(app: ApplicationRecord) {
	return [app.step1Status, app.step2Status, app.step3Status].some(
		(step) => step !== StepStatus.Pending,
	);
}

/** How many applications were sent in each of the last 12 months. */
export function countByMonth(applications: ApplicationRecord[], now = new Date()) {
	const counts = new Map<string, number>();
	for (const app of applications) {
		const key = app.dateApplied.slice(0, 7);
		counts.set(key, (counts.get(key) ?? 0) + 1);
	}

	const last = startOfMonth(now);
	const months = Array.from({ length: MAX_MONTHS }, (_, index) => {
		const date = addMonths(last, index - MAX_MONTHS + 1);
		return { date, count: counts.get(format(date, "yyyy-MM")) ?? 0 };
	});
	// Start at the first month with an application, but keep empty ones after it.
	const first = months.findIndex((month) => month.count > 0);
	return first === -1 ? [] : months.slice(Math.min(first, MAX_MONTHS - 6));
}

export function countByStatus(applications: ApplicationRecord[]) {
	return Object.values(FinalStatus).map((status) => ({
		status,
		label: STATUS_LABELS[status],
		count: applications.filter((app) => app.finalStatus === status).length,
	}));
}

/** How many applications got at least this far. */
export function countByStage(applications: ApplicationRecord[]) {
	const passed = (app: ApplicationRecord) => {
		const steps = [app.step1Status, app.step2Status, app.step3Status];
		const end = steps.findIndex((step) => step !== StepStatus.Passed);
		return end === -1 ? steps.length : end;
	};
	const reached = (steps: number) =>
		applications.filter((app) => passed(app) >= steps).length;
	return [
		{ label: "Applied", count: applications.length },
		{ label: "Passed the screen", count: reached(1) },
		{ label: "Passed the interview", count: reached(2) },
		{ label: "Got an offer", count: reached(3) },
	];
}

/** The first and last day someone applied, for the page's subtitle. */
export function appliedBetween(applications: ApplicationRecord[]) {
	const days = applications.map((app) => app.dateApplied.slice(0, 10)).sort();
	return days.length === 0
		? null
		: { first: toDay(days[0]), last: toDay(days[days.length - 1]) };
}
