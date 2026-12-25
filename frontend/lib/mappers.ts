import type { Application, Reminder, StepChange } from "@prisma/client";
import { computeFinalStatus, getDaysSinceApply } from "./status/status";
import type {
	ApplicationDetails,
	ApplicationRecord,
	ReminderRecord,
} from "@/types/application";

export function toApplicationRecord(
	application: Application,
): ApplicationRecord {
	return {
		id: application.id,
		company: application.company,
		roleTitle: application.roleTitle,
		location: application.location,
		applicationLink: application.applicationLink,
		contactPerson: application.contactPerson,
		contactInfo: application.contactInfo,
		salary: application.salary,
		step1Status: application.step1Status,
		step2Status: application.step2Status,
		step3Status: application.step3Status,
		finalStatus: computeFinalStatus(application),
		notes: application.notes,
		source: application.source,
		// Missing in demo and desktop data saved by older versions.
		jobDescription: application.jobDescription ?? null,
		interviewNotes: application.interviewNotes ?? null,
		daysSinceApply: getDaysSinceApply(application.dateApplied),
		dateApplied: application.dateApplied.toISOString(),
		nextFollowUp: application.nextFollowUp?.toISOString() ?? null,
		createdAt: application.createdAt.toISOString(),
		updatedAt: application.updatedAt.toISOString(),
	};
}

export function toApplicationDetails(
	application: Application,
	{ stepChanges }: { stepChanges: StepChange[] },
): ApplicationDetails {
	return {
		...toApplicationRecord(application),
		stepChanges: stepChanges.map((change) => ({
			id: change.id,
			step: change.step,
			fromStatus: change.fromStatus,
			toStatus: change.toStatus,
			changedAt: change.changedAt.toISOString(),
		})),
	};
}

export function toReminderRecord(reminder: Reminder): ReminderRecord {
	return {
		id: reminder.id,
		applicationId: reminder.applicationId,
		reminderType: reminder.reminderType,
		completed: reminder.completed,
		completedAt: reminder.completedAt?.toISOString() ?? null,
		reminderDate: reminder.reminderDate.toISOString(),
		createdAt: reminder.createdAt.toISOString(),
	};
}
