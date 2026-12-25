import type { FinalStatus, ReminderType } from "@prisma/client";

// Plain-language names for stored values, the same on every screen.

export const STATUS_LABELS: Record<FinalStatus, string> = {
	Applied: "Applied",
	Interviewing: "Interviewing",
	OFFER: "Offer",
	Rejected: "Rejected",
	Ghosted: "No reply",
};

export const REMINDER_LABELS: Record<ReminderType, string> = {
	FollowUp3Days: "3-day follow-up",
	FollowUp7Days: "1-week follow-up",
	FollowUp14Days: "2-week follow-up",
	Ghosted30Days: "30-day check-in",
	Custom: "Follow-up",
};

/** The interview steps, in order, named like the stations on the route map. */
export const STEPS = [
	{ key: "step1Status", label: "Screen" },
	{ key: "step2Status", label: "Interview" },
	{ key: "step3Status", label: "Final" },
] as const;

export function plural(count: number, one: string, many = `${one}s`) {
	return `${count} ${count === 1 ? one : many}`;
}
