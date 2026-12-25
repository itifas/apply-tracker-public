import { FinalStatus, ReminderType, StepStatus } from "@prisma/client";

export type ApplicationRecord = {
	id: string;
	company: string;
	roleTitle: string;
	location: string | null;
	applicationLink: string | null;
	dateApplied: string;
	daysSinceApply: number;
	contactPerson: string | null;
	contactInfo: string | null;
	salary: string | null;
	step1Status: StepStatus;
	step2Status: StepStatus;
	step3Status: StepStatus;
	finalStatus: FinalStatus;
	nextFollowUp: string | null;
	notes: string | null;
	source: string | null;
	jobDescription: string | null;
	interviewNotes: string | null;
	createdAt: string;
	updatedAt: string;
};

export type StepChangeRecord = {
	id: string;
	/** 1 = Screen, 2 = Interview, 3 = Final */
	step: number;
	fromStatus: StepStatus;
	toStatus: StepStatus;
	changedAt: string;
};

/** One application with everything its own page shows. */
export type ApplicationDetails = ApplicationRecord & {
	stepChanges: StepChangeRecord[];
};

export type ReminderRecord = {
	id: string;
	applicationId: string;
	reminderDate: string;
	reminderType: ReminderType;
	completed: boolean;
	completedAt: string | null;
	createdAt: string;
};

/** A follow-up as the lists show it, with the application it belongs to. */
export type FollowUp = ReminderRecord & {
	company: string;
	roleTitle: string;
};

export type DashboardMetrics = {
	totalApplications: number;
	interviewing: number;
	rejected: number;
	offers: number;
	ghosted: number;
	successRate: number;
};
