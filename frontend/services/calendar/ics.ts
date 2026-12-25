import type { FinalStatus, ReminderType } from "@prisma/client";
import { format } from "date-fns";
import { REMINDER_LABELS, STATUS_LABELS } from "@/lib/labels";

type ReminderWithApplication = {
	id: string;
	reminderDate: Date;
	reminderType: ReminderType;
	application: {
		id: string;
		company: string;
		roleTitle: string;
		location: string | null;
		applicationLink: string | null;
		dateApplied: Date;
		contactPerson: string | null;
		contactInfo: string | null;
		notes: string | null;
		finalStatus: FinalStatus;
		step1Status: string;
		step2Status: string;
		step3Status: string;
	};
};

function escapeICS(value: string): string {
	return value
		.replace(/\\/g, "\\\\")
		.replace(/,/g, "\\,")
		.replace(/;/g, "\\;")
		.replace(/\r\n|\r|\n/g, "\\n");
}

// RFC 5545: lines are at most 75 bytes; longer ones continue on the next line
// after a space. Never splits a character, so Greek text and emoji survive.
function foldLine(line: string): string {
	const encoder = new TextEncoder();
	let folded = "";
	let length = 0;
	for (const character of line) {
		const size = encoder.encode(character).length;
		if (length + size > 75) {
			folded += "\r\n ";
			length = 1;
		}
		folded += character;
		length += size;
	}
	return folded;
}

export function buildReminderICS(reminders: ReminderWithApplication[]): string {
	const header = [
		"BEGIN:VCALENDAR",
		"VERSION:2.0",
		"PRODID:-//Apply Tracker//EN",
		"CALSCALE:GREGORIAN",
	];

	// UTC, as calendar apps require: 20260131T093000Z
	const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, "");

	const body = reminders.flatMap((reminder) => {
		const app = reminder.application;
		const start = format(new Date(reminder.reminderDate), "yyyyMMdd");

		// Build summary: "Follow up: {company} — {roleTitle}"
		const summary = escapeICS(
			`Follow up: ${app.company} — ${app.roleTitle}`,
		);

		// Build rich description
		const descriptionParts: string[] = [
			`Company: ${app.company}`,
			`Role: ${app.roleTitle}`,
			`Follow-up: ${REMINDER_LABELS[reminder.reminderType]}`,
			`Application Date: ${format(new Date(app.dateApplied), "yyyy-MM-dd")}`,
			`Status: ${STATUS_LABELS[app.finalStatus]}`,
			`Screen: ${app.step1Status}`,
			`Interview: ${app.step2Status}`,
			`Final: ${app.step3Status}`,
		];

		if (app.applicationLink) {
			descriptionParts.push(`Application Link: ${app.applicationLink}`);
		}

		if (app.contactPerson) {
			descriptionParts.push(`Contact Person: ${app.contactPerson}`);
		}

		if (app.contactInfo) {
			descriptionParts.push(`Contact Info: ${app.contactInfo}`);
		}

		if (app.notes) {
			descriptionParts.push(`Notes: ${app.notes}`);
		}

		const description = escapeICS(descriptionParts.join("\n"));

		const eventLines = [
			"BEGIN:VEVENT",
			`UID:${reminder.id}@internship-tracker.local`,
			`DTSTAMP:${stamp}`,
			`DTSTART;VALUE=DATE:${start}`,
			`SUMMARY:${summary}`,
			`DESCRIPTION:${description}`,
		];

		if (app.location) {
			eventLines.push(`LOCATION:${escapeICS(app.location)}`);
		}

		eventLines.push("END:VEVENT");

		return eventLines;
	});

	return [...header, ...body, "END:VCALENDAR"]
		.map((line) => `${foldLine(line)}\r\n`)
		.join("");
}

export const calendarIntegrationStubs = {
	google: {
		// TODO: Add OAuth flow and token persistence for Google Calendar sync.
		async syncReminders() {
			return {
				connected: false,
				message: "Google Calendar integration is scaffolded only.",
			};
		},
	},
	outlook: {
		// TODO: Add Microsoft Graph OAuth and calendar write API integration.
		async syncReminders() {
			return {
				connected: false,
				message: "Outlook Calendar integration is scaffolded only.",
			};
		},
	},
};
