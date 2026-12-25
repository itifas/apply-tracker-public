import type { StepStatus } from "@prisma/client";
import { z } from "zod";
import { linkToStore } from "@/lib/links";
import { dayKey, parseDay } from "@/lib/utils/date";
import { normalizeStepStatus, parseRFC4180CSV, type CSVRowError } from "@/lib/csv";

// Turns pasted CSV text into validated applications. Shared by the server
// import route and the browser demo / desktop app so they accept and reject
// the same rows. Saving is left to the caller.

/** Max CSV size (bytes, UTF-8) and data rows per import. */
export const MAX_IMPORT_BYTES = 1024 * 1024;
export const MAX_IMPORT_ROWS = 1000;

/**
 * Columns written by the export that the app works out or owns itself.
 * They are accepted, so an export can be imported again, but ignored.
 */
const IGNORED_COLUMNS = [
	"id",
	"daysSinceApply",
	"finalStatus",
	"createdAt",
	"updatedAt",
] as const;

const SHORT = 200;
const LONG = 50_000;

const optionalText = (max: number) =>
	z
		.string()
		.max(max, `must be at most ${max} characters`)
		.optional()
		.transform((value) => (value ? value : null));

const isDate = (value: string) => parseDay(value) !== null;

const importRowSchema = z.object({
	company: z
		.string()
		.min(1, "is required")
		.max(SHORT, `must be at most ${SHORT} characters`),
	roleTitle: z
		.string()
		.min(1, "is required")
		.max(SHORT, `must be at most ${SHORT} characters`),
	dateApplied: z
		.string()
		.min(1, "is required")
		.refine(isDate, "is not a valid date"),
	location: optionalText(SHORT),
	applicationLink: z
		.string()
		.max(2000, "must be at most 2000 characters")
		.optional()
		.refine(
			(value) => linkToStore(value) !== undefined,
			"must be a web address, such as https://example.com/job",
		)
		.transform((value) => linkToStore(value) ?? null),
	contactPerson: optionalText(SHORT),
	contactInfo: optionalText(SHORT),
	salary: optionalText(SHORT),
	step1Status: z.string().max(50).optional(),
	step2Status: z.string().max(50).optional(),
	step3Status: z.string().max(50).optional(),
	nextFollowUp: z
		.string()
		.optional()
		.refine((value) => !value || isDate(value), "is not a valid date"),
	notes: optionalText(LONG),
	source: optionalText(SHORT),
	jobDescription: optionalText(LONG),
	interviewNotes: optionalText(LONG),
});

export type ImportedApplication = {
	company: string;
	roleTitle: string;
	location: string | null;
	applicationLink: string | null;
	dateApplied: Date;
	contactPerson: string | null;
	contactInfo: string | null;
	salary: string | null;
	step1Status: StepStatus;
	step2Status: StepStatus;
	step3Status: StepStatus;
	nextFollowUp: Date | null;
	notes: string | null;
	source: string | null;
	jobDescription: string | null;
	interviewNotes: string | null;
};

export interface ImportSummary {
	created: number;
	/** Rows not created for any reason (errors and duplicates). */
	skipped: number;
	/** Rows skipped because the application is already in the tracker. */
	duplicates: number;
	errors: CSVRowError[];
}

export type ImportPlan =
	| {
			ok: true;
			/** Rows to save, with the line each one started on. */
			applications: Array<{ lineNumber: number; application: ImportedApplication }>;
			summary: ImportSummary;
	  }
	| { ok: false; error: string };

type ExistingApplication = {
	company: string;
	roleTitle: string;
	dateApplied: Date;
};

/** Same company, role and calendar day counts as the same application. */
export function dedupeKey(app: ExistingApplication): string {
	return JSON.stringify([
		app.company.trim().toLowerCase(),
		app.roleTitle.trim().toLowerCase(),
		dayKey(app.dateApplied),
	]);
}

export function byteLength(text: string): number {
	return new TextEncoder().encode(text).length;
}

export function planCSVImport(
	csvData: string,
	existing: ExistingApplication[],
): ImportPlan {
	if (byteLength(csvData) > MAX_IMPORT_BYTES) {
		return {
			ok: false,
			error: `The CSV is too large. The limit is ${MAX_IMPORT_BYTES / 1024 / 1024} MB.`,
		};
	}

	const parsed = parseRFC4180CSV(csvData);
	if (parsed.rows.length > MAX_IMPORT_ROWS) {
		return {
			ok: false,
			error: `The CSV has ${parsed.rows.length} rows. The limit is ${MAX_IMPORT_ROWS} rows per import.`,
		};
	}

	const summary: ImportSummary = {
		created: 0,
		// Rows that couldn't be read are not imported.
		skipped: parsed.errors.length,
		duplicates: 0,
		errors: [...parsed.errors],
	};
	const applications: Array<{
		lineNumber: number;
		application: ImportedApplication;
	}> = [];
	const seen = new Set(existing.map(dedupeKey));

	parsed.rows.forEach((source, index) => {
		const row = { ...source };
		const lineNumber = parsed.lineNumbers[index] ?? index + 2;
		for (const column of IGNORED_COLUMNS) {
			delete row[column];
		}

		const result = importRowSchema.safeParse(row);
		if (!result.success) {
			summary.skipped += 1;
			summary.errors.push({
				lineNumber,
				reason: result.error.issues
					.map((issue) => `${issue.path.join(".") || "row"} ${issue.message}`)
					.join("; "),
			});
			return;
		}

		const data = result.data;
		const application: ImportedApplication = {
			company: data.company,
			roleTitle: data.roleTitle,
			location: data.location,
			applicationLink: data.applicationLink,
			dateApplied: parseDay(data.dateApplied) as Date,
			contactPerson: data.contactPerson,
			contactInfo: data.contactInfo,
			salary: data.salary,
			step1Status: normalizeStepStatus(data.step1Status),
			step2Status: normalizeStepStatus(data.step2Status),
			step3Status: normalizeStepStatus(data.step3Status),
			nextFollowUp: data.nextFollowUp ? parseDay(data.nextFollowUp) : null,
			notes: data.notes,
			source: data.source,
			jobDescription: data.jobDescription,
			interviewNotes: data.interviewNotes,
		};

		const key = dedupeKey(application);
		if (seen.has(key)) {
			summary.skipped += 1;
			summary.duplicates += 1;
			return;
		}
		seen.add(key);
		applications.push({ lineNumber, application });
	});

	summary.errors.sort((x, y) => x.lineNumber - y.lineNumber);
	return { ok: true, applications, summary };
}
