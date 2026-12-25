import type { Application, StepChange, StepStatus } from "@prisma/client";

type Steps = Pick<Application, "step1Status" | "step2Status" | "step3Status">;
type SavedChange = Pick<StepChange, "id" | "step" | "fromStatus" | "changedAt">;
type NewChange = {
	step: number;
	fromStatus: StepStatus;
	toStatus: StepStatus;
	changedAt: Date;
};

const UNDO_MINUTES = 10;

const listOf = (steps: Steps) => [
	steps.step1Status,
	steps.step2Status,
	steps.step3Status,
];

/**
 * What to record when the steps of an application change. Picking the wrong
 * value and correcting it within a few minutes counts as one change, or as none
 * when the step ends up where it was.
 */
export function planStepChanges(
	before: Steps,
	after: Steps,
	history: SavedChange[],
	now = new Date(),
): { removeIds: string[]; add: NewChange[] } {
	const removeIds: string[] = [];
	const add: NewChange[] = [];
	const undoFrom = now.getTime() - UNDO_MINUTES * 60_000;

	listOf(before).forEach((previous, index) => {
		const toStatus = listOf(after)[index];
		if (toStatus === previous) {
			return;
		}
		const step = index + 1;
		const recent = history
			.filter(
				(change) => change.step === step && change.changedAt.getTime() > undoFrom,
			)
			.sort((a, b) => a.changedAt.getTime() - b.changedAt.getTime());
		removeIds.push(...recent.map((change) => change.id));

		const fromStatus = recent[0]?.fromStatus ?? previous;
		if (fromStatus !== toStatus) {
			add.push({ step, fromStatus, toStatus, changedAt: now });
		}
	});
	return { removeIds, add };
}
