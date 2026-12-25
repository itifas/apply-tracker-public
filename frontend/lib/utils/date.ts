import { format, isValid, parseISO } from "date-fns";

/**
 * The calendar day of a saved date. Dates are saved as midnight UTC, so read
 * only the day: otherwise people west of UTC see the day before.
 */
export function toDay(date: string): Date {
	return parseISO(date.slice(0, 10));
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
