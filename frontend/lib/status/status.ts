import { FinalStatus, StepStatus } from "@prisma/client";
import { differenceInCalendarDays } from "date-fns";
import { toDay } from "../utils/date";

type StatusInput = {
	step1Status: StepStatus;
	step2Status: StepStatus;
	step3Status: StepStatus;
	dateApplied: Date;
};

export function getDaysSinceApply(dateApplied: Date): number {
	return Math.max(differenceInCalendarDays(new Date(), toDay(dateApplied)), 0);
}

export function computeFinalStatus(input: StatusInput): FinalStatus {
	const { step1Status, step2Status, step3Status, dateApplied } = input;
	const steps = [step1Status, step2Status, step3Status];
	const daysSinceApply = getDaysSinceApply(dateApplied);

	if (steps.includes(StepStatus.Rejected)) {
		return FinalStatus.Rejected;
	}

	if (steps.every((step) => step === StepStatus.Passed)) {
		return FinalStatus.OFFER;
	}

	if (steps.some((step) => step === StepStatus.Passed)) {
		return FinalStatus.Interviewing;
	}

	return daysSinceApply >= 30 ? FinalStatus.Ghosted : FinalStatus.Applied;
}

/**
 * The status as of today. The stored one is from the last save, so an
 * application that has since passed 30 days would still say Applied.
 */
export function withCurrentStatus<T extends StatusInput>(
	application: T,
): T & { finalStatus: FinalStatus } {
	return { ...application, finalStatus: computeFinalStatus(application) };
}
