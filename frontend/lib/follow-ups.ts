import { ReminderType, type Application, type Reminder } from "@prisma/client";
import { addDays, differenceInCalendarDays } from "date-fns";
import { withCurrentStatus } from "@/lib/status/status";
import { toDay } from "@/lib/utils/date";

// When to follow up, in days after applying.
const USUAL_FOLLOW_UPS = [
	{ reminderType: ReminderType.FollowUp3Days, days: 3 },
	{ reminderType: ReminderType.FollowUp7Days, days: 7 },
	{ reminderType: ReminderType.FollowUp14Days, days: 14 },
	{ reminderType: ReminderType.Ghosted30Days, days: 30 },
];

/**
 * The usual follow-ups that are still missing: only for applications that are
 * waiting for an answer, and never in the past.
 */
export function missingFollowUps(
	applications: Application[],
	existing: Array<Pick<Reminder, "id" | "applicationId" | "reminderType">>,
	now = new Date(),
) {
	// The id tells where a follow-up came from, even after its type was edited.
	const known = new Set(
		existing.flatMap((item) => [
			item.id,
			`${item.applicationId}-${item.reminderType}`,
		]),
	);
	const today = now.toISOString().slice(0, 10);

	return applications
		.map((application) => withCurrentStatus(application))
		.filter(
			(app) => app.finalStatus === "Applied" || app.finalStatus === "Interviewing",
		)
		.flatMap((app) =>
			USUAL_FOLLOW_UPS.map(({ reminderType, days }) => ({
				id: `${app.id}-${reminderType}`,
				applicationId: app.id,
				reminderDate: addDays(app.dateApplied, days),
				reminderType,
				completed: false,
				completedAt: null,
			})),
		)
		.filter(
			(item) =>
				!known.has(item.id) &&
				item.reminderDate.toISOString().slice(0, 10) >= today,
		);
}

/** The fields to save when a follow-up is marked done or not done. */
export function completion(
	reminder: Pick<Reminder, "completed" | "completedAt">,
	completed: boolean,
	now = new Date(),
) {
	return {
		completed,
		// Marking it done twice keeps the first date.
		completedAt: completed
			? reminder.completed
				? reminder.completedAt
				: now
			: null,
	};
}

export type FollowUpGroup = "overdue" | "today" | "tomorrow" | "later" | "done";

/** Sorts follow-ups into the sections of the Follow-ups page. */
export function groupFollowUps<
	T extends { reminderDate: string; completed: boolean },
>(items: T[], now = new Date()): Record<FollowUpGroup, T[]> {
	const groups: Record<FollowUpGroup, T[]> = {
		overdue: [],
		today: [],
		tomorrow: [],
		later: [],
		done: [],
	};
	for (const item of items) {
		const days = differenceInCalendarDays(toDay(item.reminderDate), now);
		const group = item.completed
			? "done"
			: days < 0
				? "overdue"
				: days === 0
					? "today"
					: days === 1
						? "tomorrow"
						: "later";
		groups[group].push(item);
	}
	groups.done.reverse(); // Newest first.
	return groups;
}
