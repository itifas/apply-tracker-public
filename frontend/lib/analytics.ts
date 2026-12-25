import { FinalStatus, StepStatus } from "@prisma/client";
import { addMonths, format, startOfMonth } from "date-fns";
import { STATUS_LABELS } from "@/lib/labels";
import { dayKey, toDay } from "@/lib/utils/date";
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

/** Invited further: the first step was passed. */
export function hasInterview(app: ApplicationRecord) {
	return app.step1Status === StepStatus.Passed;
}

const MAX_SOURCES = 8;

/** Replies and interviews for each place applications were found. */
export function ratesBySource(applications: ApplicationRecord[]) {
	type Row = { source: string; total: number; replies: number; interviews: number };
	const rows = new Map<string, Row>();
	for (const app of applications) {
		const source = app.source?.trim() || "Not filled in";
		const key = source.toLowerCase();
		const row = rows.get(key) ?? { source, total: 0, replies: 0, interviews: 0 };
		row.total += 1;
		row.replies += Number(hasReply(app));
		row.interviews += Number(hasInterview(app));
		rows.set(key, row);
	}

	const sorted = Array.from(rows.values()).sort(
		(a, b) => b.total - a.total || a.source.localeCompare(b.source),
	);
	if (sorted.length <= MAX_SOURCES) {
		return sorted;
	}
	const rest = sorted.slice(MAX_SOURCES - 1);
	const sum = (key: "total" | "replies" | "interviews") =>
		rest.reduce((result, row) => result + row[key], 0);
	return [
		...sorted.slice(0, MAX_SOURCES - 1),
		{
			source: `${rest.length} others`,
			total: sum("total"),
			replies: sum("replies"),
			interviews: sum("interviews"),
		},
	];
}

/** How many applications were sent in each of the last 12 months. */
export function countByMonth(applications: ApplicationRecord[], now = new Date()) {
	const counts = new Map<string, number>();
	for (const app of applications) {
		const key = dayKey(app.dateApplied).slice(0, 7);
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
	const days = applications.map((app) => dayKey(app.dateApplied)).sort();
	return days.length === 0
		? null
		: { first: toDay(days[0]), last: toDay(days[days.length - 1]) };
}
