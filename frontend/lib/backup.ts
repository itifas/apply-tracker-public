import type { Application, Reminder, StepChange } from "@prisma/client";
import { FinalStatus, ReminderType, StepStatus } from "@prisma/client";
import { z } from "zod";
import { computeFinalStatus } from "@/lib/status/status";

// One-file backup and restore, shared by the server routes
// (app/api/backup) and the browser demo / desktop app (lib/demo/api.ts).
//
// The file is JSON: every application with its follow-up reminders nested
// inside it. Unlike CSV it keeps reminders, created/updated dates and
// completed follow-ups, so restoring gives back exactly what was saved.

export const BACKUP_FORMAT = "apply-tracker-backup";
export const BACKUP_VERSION = 1;
/**
 * Largest backup file accepted for restore. It is the only limit: the app itself
 * doesn't limit text lengths or counts, and a backup it made must always restore.
 */
export const MAX_BACKUP_MB = 50;
export const MAX_BACKUP_BYTES = MAX_BACKUP_MB * 1024 * 1024;
export const BACKUP_TOO_LARGE = `The backup file is too large (limit ${MAX_BACKUP_MB} MB).`;

type BackupReminder = {
	reminderDate: string;
	reminderType: ReminderType;
	completed: boolean;
	completedAt: string | null;
	createdAt: string;
};

type BackupStepChange = {
	step: number;
	fromStatus: StepStatus;
	toStatus: StepStatus;
	changedAt: string;
};

type BackupApplication = {
	company: string;
	roleTitle: string;
	location: string | null;
	applicationLink: string | null;
	dateApplied: string;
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
	reminders: BackupReminder[];
	stepChanges: BackupStepChange[];
};

export type BackupFile = {
	format: typeof BACKUP_FORMAT;
	version: typeof BACKUP_VERSION;
	exportedAt: string;
	applications: BackupApplication[];
};

export function backupFileName(date = new Date()): string {
	return `apply-tracker-backup-${date.toISOString().slice(0, 10)}.json`;
}

/** Everything a person has in the tracker, as rows. */
export type TrackerData = {
	applications: Application[];
	reminders: Reminder[];
	stepChanges: StepChange[];
};

function groupByApplication<T extends { applicationId: string }>(rows: T[]) {
	const groups = new Map<string, T[]>();
	for (const row of rows) {
		const group = groups.get(row.applicationId);
		if (group) {
			group.push(row);
		} else {
			groups.set(row.applicationId, [row]);
		}
	}
	return (applicationId: string) => groups.get(applicationId) ?? [];
}

export function buildBackup(data: TrackerData, now = new Date()): BackupFile {
	const remindersOf = groupByApplication(data.reminders);
	const stepChangesOf = groupByApplication(data.stepChanges);

	return {
		format: BACKUP_FORMAT,
		version: BACKUP_VERSION,
		exportedAt: now.toISOString(),
		applications: data.applications.map((app) => ({
			company: app.company,
			roleTitle: app.roleTitle,
			location: app.location,
			applicationLink: app.applicationLink,
			dateApplied: app.dateApplied.toISOString(),
			contactPerson: app.contactPerson,
			contactInfo: app.contactInfo,
			salary: app.salary,
			step1Status: app.step1Status,
			step2Status: app.step2Status,
			step3Status: app.step3Status,
			finalStatus: app.finalStatus,
			nextFollowUp: app.nextFollowUp?.toISOString() ?? null,
			notes: app.notes,
			source: app.source,
			jobDescription: app.jobDescription ?? null,
			interviewNotes: app.interviewNotes ?? null,
			createdAt: app.createdAt.toISOString(),
			updatedAt: app.updatedAt.toISOString(),
			reminders: remindersOf(app.id).map((reminder) => ({
				reminderDate: reminder.reminderDate.toISOString(),
				reminderType: reminder.reminderType,
				completed: reminder.completed,
				completedAt: reminder.completedAt?.toISOString() ?? null,
				createdAt: reminder.createdAt.toISOString(),
			})),
			stepChanges: stepChangesOf(app.id).map((change) => ({
				step: change.step,
				fromStatus: change.fromStatus,
				toStatus: change.toStatus,
				changedAt: change.changedAt.toISOString(),
			})),
		})),
	};
}

const isoDate = z
	.string()
	.refine((value) => !isNaN(new Date(value).getTime()), "is not a valid date");
const text = z.string().nullable().default(null);

const reminderSchema = z.object({
	reminderDate: isoDate,
	reminderType: z.nativeEnum(ReminderType),
	completed: z.boolean().default(false),
	completedAt: isoDate.nullable().default(null),
	createdAt: isoDate.optional(),
});

const stepChangeSchema = z.object({
	step: z.number().int().min(1).max(3),
	fromStatus: z.nativeEnum(StepStatus),
	toStatus: z.nativeEnum(StepStatus),
	changedAt: isoDate,
});

const applicationSchema = z.object({
	company: z.string(),
	roleTitle: z.string(),
	location: text,
	applicationLink: text,
	dateApplied: isoDate,
	contactPerson: text,
	contactInfo: text,
	salary: text,
	step1Status: z.nativeEnum(StepStatus).default(StepStatus.Pending),
	step2Status: z.nativeEnum(StepStatus).default(StepStatus.Pending),
	step3Status: z.nativeEnum(StepStatus).default(StepStatus.Pending),
	nextFollowUp: isoDate.nullable().default(null),
	notes: text,
	source: text,
	jobDescription: text,
	interviewNotes: text,
	createdAt: isoDate.optional(),
	updatedAt: isoDate.optional(),
	reminders: z.array(reminderSchema).default([]),
	// Files from before the timeline don't have these.
	stepChanges: z.array(stepChangeSchema).default([]),
});

const backupSchema = z.object({
	format: z.literal(BACKUP_FORMAT),
	version: z.literal(BACKUP_VERSION),
	exportedAt: isoDate.optional(),
	applications: z.array(applicationSchema),
});

/** An application ready to save, without ids (the store makes new ones). */
export type RestoredApplication = Omit<Application, "id" | "userId"> & {
	reminders: Array<Omit<Reminder, "id" | "applicationId">>;
	stepChanges: Array<Omit<StepChange, "id" | "applicationId">>;
};

export type RestorePlan =
	| { ok: true; applications: RestoredApplication[]; reminderCount: number }
	| { ok: false; error: string };

// Checks the whole file before anything is changed. Returns plain errors a
// person can act on; the first problem found is reported.
export function parseBackup(input: unknown): RestorePlan {
	if (
		!input ||
		typeof input !== "object" ||
		(input as { format?: unknown }).format !== BACKUP_FORMAT
	) {
		return {
			ok: false,
			error: "This isn't an Apply Tracker backup file.",
		};
	}
	if ((input as { version?: unknown }).version !== BACKUP_VERSION) {
		return {
			ok: false,
			error:
				"This backup was made by a different version of Apply Tracker. Update the app and try again.",
		};
	}

	const result = backupSchema.safeParse(input);
	if (!result.success) {
		const issue = result.error.issues[0];
		const where = issue.path
			.map((part) => (typeof part === "number" ? `#${part + 1}` : part))
			.join(" ");
		return {
			ok: false,
			error: `The backup file is damaged (${where}: ${issue.message}). Nothing was changed.`,
		};
	}

	const now = new Date();
	let reminderCount = 0;
	const applications = result.data.applications.map((app) => {
		const dateApplied = new Date(app.dateApplied);
		reminderCount += app.reminders.length;
		return {
			company: app.company,
			roleTitle: app.roleTitle,
			location: app.location,
			applicationLink: app.applicationLink,
			dateApplied,
			contactPerson: app.contactPerson,
			contactInfo: app.contactInfo,
			salary: app.salary,
			step1Status: app.step1Status,
			step2Status: app.step2Status,
			step3Status: app.step3Status,
			// Worked out again rather than trusted from the file.
			finalStatus: computeFinalStatus({ ...app, dateApplied }),
			nextFollowUp: app.nextFollowUp ? new Date(app.nextFollowUp) : null,
			notes: app.notes,
			source: app.source,
			jobDescription: app.jobDescription ?? null,
			interviewNotes: app.interviewNotes ?? null,
			createdAt: app.createdAt ? new Date(app.createdAt) : now,
			updatedAt: app.updatedAt ? new Date(app.updatedAt) : now,
			reminders: app.reminders.map((reminder) => ({
				reminderDate: new Date(reminder.reminderDate),
				reminderType: reminder.reminderType,
				completed: reminder.completed,
				completedAt: reminder.completedAt
					? new Date(reminder.completedAt)
					: null,
				createdAt: reminder.createdAt ? new Date(reminder.createdAt) : now,
			})),
			stepChanges: app.stepChanges.map((change) => ({
				...change,
				changedAt: new Date(change.changedAt),
			})),
		};
	});

	return { ok: true, applications, reminderCount };
}

/** The rows to save for a checked backup. Every row gets a new id. */
export function toTrackerData(
	applications: RestoredApplication[],
	userId: string,
	createId: () => string,
): TrackerData {
	const data: TrackerData = { applications: [], reminders: [], stepChanges: [] };
	for (const { reminders, stepChanges, ...application } of applications) {
		const applicationId = createId();
		const own = <T,>(rows: T[]) =>
			rows.map((row) => ({ ...row, id: createId(), applicationId }));
		data.applications.push({ ...application, id: applicationId, userId });
		data.reminders.push(...own(reminders));
		data.stepChanges.push(...own(stepChanges));
	}
	return data;
}
