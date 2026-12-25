import type { Application } from "@prisma/client";
import { ReminderType, StepStatus } from "@prisma/client";
import { LINK_ERROR, linkToStore } from "@/lib/links";

// Checks what the forms send before it is saved. Shared by the server routes
// and the browser demo / desktop app, so both accept and refuse the same.

type Body = Record<string, unknown>;
type Checked<T> = { ok: true; data: T } | { ok: false; error: string };

const TEXT_FIELDS = [
	"location",
	"contactPerson",
	"contactInfo",
	"salary",
	"notes",
	"source",
	"jobDescription",
	"interviewNotes",
] as const;
const STEP_FIELDS = ["step1Status", "step2Status", "step3Status"] as const;

/** The fields a person can fill in. */
export type ApplicationFields = Pick<
	Application,
	| "company"
	| "roleTitle"
	| "applicationLink"
	| "dateApplied"
	| "nextFollowUp"
	| (typeof TEXT_FIELDS)[number]
	| (typeof STEP_FIELDS)[number]
>;

const REQUIRED_ERROR = "Company, role title and date applied are required.";

export function parseDate(value: unknown): Date | null {
	const date = new Date(String(value ?? ""));
	return Number.isNaN(date.getTime()) ? null : date;
}

function isStepStatus(value: unknown): value is StepStatus {
	return Object.values(StepStatus).includes(value as StepStatus);
}

export function isReminderType(value: unknown): value is ReminderType {
	return Object.values(ReminderType).includes(value as ReminderType);
}

/** Checks the fields that are present; the others are left out of `data`. */
export function parseApplicationChanges(
	body: Body,
): Checked<Partial<ApplicationFields>> {
	const data: Partial<ApplicationFields> = {};
	const fail = (error: string) => ({ ok: false, error }) as const;

	for (const field of ["company", "roleTitle"] as const) {
		if (body[field] !== undefined) {
			const value = String(body[field] ?? "").trim();
			if (!value) {
				return fail(REQUIRED_ERROR);
			}
			data[field] = value;
		}
	}
	for (const field of TEXT_FIELDS) {
		if (body[field] !== undefined) {
			const value = String(body[field] ?? "");
			data[field] = value.trim() ? value : null;
		}
	}
	if (body.applicationLink !== undefined) {
		const link = linkToStore(body.applicationLink);
		if (link === undefined) {
			return fail(LINK_ERROR);
		}
		data.applicationLink = link;
	}
	if (body.dateApplied !== undefined) {
		const date = parseDate(body.dateApplied);
		if (!date) {
			return fail("The date applied is not a valid date.");
		}
		data.dateApplied = date;
	}
	if (body.nextFollowUp !== undefined) {
		const date = body.nextFollowUp ? parseDate(body.nextFollowUp) : null;
		if (body.nextFollowUp && !date) {
			return fail("The next follow-up is not a valid date.");
		}
		data.nextFollowUp = date;
	}
	for (const field of STEP_FIELDS) {
		const value = body[field];
		if (value !== undefined) {
			if (!isStepStatus(value)) {
				return fail("A step must be Pending, Passed or Rejected.");
			}
			data[field] = value;
		}
	}

	return { ok: true, data };
}

/** Checks a new application and fills in what was left empty. */
export function parseNewApplication(body: Body): Checked<ApplicationFields> {
	if (!body.company || !body.roleTitle || !body.dateApplied) {
		return { ok: false, error: REQUIRED_ERROR };
	}
	const changes = parseApplicationChanges(body);
	if (!changes.ok) {
		return changes;
	}
	return {
		ok: true,
		data: {
			location: null,
			applicationLink: null,
			contactPerson: null,
			contactInfo: null,
			salary: null,
			notes: null,
			source: null,
			jobDescription: null,
			interviewNotes: null,
			nextFollowUp: null,
			step1Status: StepStatus.Pending,
			step2Status: StepStatus.Pending,
			step3Status: StepStatus.Pending,
			...(changes.data as Pick<
				ApplicationFields,
				"company" | "roleTitle" | "dateApplied"
			>),
		},
	};
}

/** Reads a JSON request body; anything else counts as empty. */
export async function readBody(request: Request): Promise<Body> {
	const body: unknown = await request.json().catch(() => null);
	return body && typeof body === "object" && !Array.isArray(body)
		? (body as Body)
		: {};
}
