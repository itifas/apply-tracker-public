import { STEPS, REMINDER_LABELS } from "@/lib/labels";
import type { ApplicationDetails, ReminderRecord } from "@/types/application";

export type TimelineEntry = {
	key: string;
	text: string;
	/** Missing for steps that changed before the app kept a history. */
	date: string | null;
	tone: "neutral" | "good" | "bad";
};

const STEP_TEXT = {
	Passed: { text: "passed", tone: "good" },
	Rejected: { text: "rejected", tone: "bad" },
	Pending: { text: "set back to pending", tone: "neutral" },
} as const;

/** Everything that happened with one application, newest first. */
export function buildTimeline(
	application: ApplicationDetails,
	reminders: ReminderRecord[],
): TimelineEntry[] {
	const dated: Array<TimelineEntry & { date: string }> = [
		...application.stepChanges.map((change) => ({
			key: change.id,
			text: `${STEPS[change.step - 1].label} ${STEP_TEXT[change.toStatus].text}`,
			date: change.changedAt,
			tone: STEP_TEXT[change.toStatus].tone,
		})),
		...reminders.flatMap((reminder) =>
			reminder.completedAt
				? [
						{
							key: reminder.id,
							text: `${REMINDER_LABELS[reminder.reminderType]} done`,
							date: reminder.completedAt,
							tone: "neutral" as const,
						},
					]
				: [],
		),
	];
	dated.sort((a, b) => b.date.localeCompare(a.date));

	const undated = STEPS.flatMap(({ key, label }, index): TimelineEntry[] => {
		const status = application[key];
		const recorded = application.stepChanges.some(
			(change) => change.step === index + 1,
		);
		return status === "Pending" || recorded
			? []
			: [
					{
						key,
						text: `${label} ${STEP_TEXT[status].text}`,
						date: null,
						tone: STEP_TEXT[status].tone,
					},
				];
	}).reverse();

	return [
		...dated,
		...undated,
		{
			key: "applied",
			text: "Applied",
			date: application.dateApplied,
			tone: "neutral",
		},
	];
}
