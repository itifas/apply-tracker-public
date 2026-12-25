import type { Application, Reminder, StepChange } from "@prisma/client";
import { ReminderType, StepStatus } from "@prisma/client";
import { addDays } from "date-fns";
import { getSampleApplications } from "@/lib/sample-data";
import { computeFinalStatus } from "@/lib/status/status";
import { isDesktop } from "./config";

export const DEMO_USER_ID = "demo-user";
export const DEMO_USER = {
	id: DEMO_USER_ID,
	username: "demo",
	email: null,
	fullName: "Demo User",
};

const STORAGE_KEY = "apply-tracker-demo-v1";
const UNREADABLE_KEY = "apply-tracker-demo-v1-unreadable";

export type DemoDB = {
	applications: Application[];
	reminders: Reminder[];
	stepChanges: StepChange[];
};

let memoryDB: DemoDB | null = null;

export function createId() {
	if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
		return crypto.randomUUID();
	}
	return `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
}

function seed(): DemoDB {
	if (isDesktop) {
		return { applications: [], reminders: [], stepChanges: [] };
	}

	const now = new Date();
	const applications: Application[] = [];
	const reminders: Reminder[] = [];
	const stepChanges: StepChange[] = [];

	for (const input of getSampleApplications(now)) {
		const application: Application = {
			id: createId(),
			userId: DEMO_USER_ID,
			...input,
			jobDescription: input.jobDescription ?? null,
			interviewNotes: input.interviewNotes ?? null,
			finalStatus: computeFinalStatus(input),
			nextFollowUp: addDays(now, 3),
			createdAt: input.dateApplied,
			updatedAt: input.dateApplied,
		};
		applications.push(application);

		[input.step1Status, input.step2Status, input.step3Status].forEach(
			(toStatus, index) => {
				if (toStatus !== StepStatus.Pending) {
					stepChanges.push({
						id: createId(),
						applicationId: application.id,
						step: index + 1,
						fromStatus: StepStatus.Pending,
						toStatus,
						changedAt: addDays(input.dateApplied, 3 * (index + 1)),
					});
				}
			},
		);

		for (const [days, reminderType] of [
			[3, ReminderType.FollowUp3Days],
			[7, ReminderType.FollowUp7Days],
		] as const) {
			reminders.push({
				id: createId(),
				applicationId: application.id,
				reminderDate: addDays(input.dateApplied, days),
				reminderType,
				completed: false,
				completedAt: null,
				createdAt: now,
			});
		}
	}

	return { applications, reminders, stepChanges };
}

const dateKeys = new Set([
	"dateApplied",
	"nextFollowUp",
	"createdAt",
	"updatedAt",
	"reminderDate",
	"completedAt",
	"changedAt",
]);

function revive(key: string, value: unknown) {
	return dateKeys.has(key) && typeof value === "string"
		? new Date(value)
		: value;
}

// Returns null when the data can't be used. Data saved by older versions lacks
// the newer lists and fields, so those start empty.
function readDemoDB(value: unknown): DemoDB | null {
	const db = value as Partial<DemoDB> | null;
	if (!Array.isArray(db?.applications) || !Array.isArray(db?.reminders)) {
		return null;
	}
	return {
		applications: db.applications,
		reminders: db.reminders.map((reminder) => ({
			...reminder,
			completedAt: reminder.completedAt ?? null,
		})),
		stepChanges: Array.isArray(db.stepChanges) ? db.stepChanges : [],
	};
}

// Data that can't be read is kept under another key before starting fresh, so
// it can still be rescued. The first copy wins: it is the one with real data.
function setAsideUnreadable(raw: string) {
	try {
		if (window.localStorage.getItem(UNREADABLE_KEY) === null) {
			window.localStorage.setItem(UNREADABLE_KEY, raw);
		}
	} catch {
		// No room for a copy.
	}
}

export function loadDB(): DemoDB {
	if (memoryDB) {
		return memoryDB;
	}

	let raw: string | null = null;
	try {
		raw = window.localStorage.getItem(STORAGE_KEY);
	} catch {
		// Storage unavailable: keep data in memory for this visit.
	}
	if (raw) {
		try {
			const stored = readDemoDB(JSON.parse(raw, revive));
			if (stored) {
				memoryDB = stored;
				return stored;
			}
		} catch {
			// Not readable: handled below.
		}
		setAsideUnreadable(raw);
	}

	memoryDB = seed();
	try {
		saveDB(memoryDB);
	} catch {
		// Nothing of the user's to lose yet: continue in memory.
		memoryDB ??= seed();
	}
	return memoryDB;
}

/** The change didn't fit in the browser's storage. The earlier data is intact. */
export class StorageFullError extends Error {
	constructor() {
		super(
			"There isn't enough storage space left, so nothing was changed. Download a backup and delete applications you no longer need.",
		);
	}
}

export function saveDB(db: DemoDB) {
	memoryDB = db;
	const data = JSON.stringify(db);
	let storage: Storage;
	try {
		storage = window.localStorage;
		// Throws when storage is switched off, not when it is full.
		storage.getItem(STORAGE_KEY);
	} catch {
		return; // Keep data in memory for this visit.
	}
	try {
		storage.setItem(STORAGE_KEY, data);
	} catch {
		if (storage.getItem(STORAGE_KEY) === null) {
			return; // Nothing can be stored here at all (some private modes).
		}
		// A failed write leaves the old value in place: read it again next time,
		// instead of showing a change that would be gone after a reload.
		memoryDB = null;
		throw new StorageFullError();
	}
}

export function resetDB() {
	memoryDB = null;
	try {
		window.localStorage.removeItem(STORAGE_KEY);
	} catch {
		// ignore
	}
}
