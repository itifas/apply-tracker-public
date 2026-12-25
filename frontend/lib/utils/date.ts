import { format, isValid, parseISO } from "date-fns";

const DAY = 24 * 60 * 60 * 1000;

/**
 * The calendar day of a saved date, such as "2026-12-25". Days are saved as
 * midnight UTC, so they are never read in the person's own time zone.
 *
 * Older versions sometimes saved midnight in the person's own time zone, such as
 * 22:00 UTC the day before in Cyprus. So exactly 21:00, 22:00 or 23:00 UTC counts as
 * the next day. That covers Europe; such an old date from further east can show
 * as the day before.
 */
export function dayKey(date: Date | string): string {
	const time = new Date(date).getTime();
	if (Number.isNaN(time)) {
		return "";
	}
	const [day, clock] = new Date(time).toISOString().split("T");
	return /^2[1-3]:00:00\.000Z$/.test(clock)
		? addDaysUTC(new Date(day), 1).toISOString().slice(0, 10)
		: day;
}

/** The same day as midnight in the person's own time zone, for display. */
export function toDay(date: Date | string): Date {
	return parseISO(dayKey(date));
}

/** A number of days later. Not affected by the clocks going forward or back. */
export function addDaysUTC(date: Date, days: number): Date {
	return new Date(date.getTime() + days * DAY);
}

const HAS_TIME_ZONE = /^\d{4}(-\d{2}){0,2}$|T.*(Z|[+-]\d{2}:?\d{2})$/i;

/** Reads a day someone typed, in any notation the browser knows. */
export function parseDay(value: string): Date | null {
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) {
		return null;
	}
	// "12/05/2026" is read as midnight in the person's own time zone.
	return HAS_TIME_ZONE.test(value.trim())
		? date
		: new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
}

export function formatDate(date: Date | string | null | undefined): string {
	if (!date) {
		return "-";
	}

	const parsed = typeof date === "string" ? toDay(date) : date;
	if (!isValid(parsed)) {
		return "-";
	}

	return format(parsed, "MMM d, yyyy");
}
