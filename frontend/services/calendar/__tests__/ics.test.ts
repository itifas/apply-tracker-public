import { describe, expect, it } from "vitest";
import { buildReminderICS } from "@/services/calendar/ics";

const reminder = {
	id: "r1",
	reminderDate: new Date(2026, 0, 18, 12),
	reminderType: "FollowUp7Days" as const,
	application: {
		id: "a1",
		company: "Παράδειγμα, Α.Ε.",
		roleTitle: "Developer; Web",
		location: "Λευκωσία",
		applicationLink: "https://jobs.example.com/1",
		dateApplied: new Date(2026, 0, 11, 12),
		contactPerson: null,
		contactInfo: null,
		notes: `Πρώτη γραμμή\r\nδεύτερη 🚆 ${"μακρύ κείμενο ".repeat(20)}`,
		finalStatus: "Ghosted" as const,
		step1Status: "Pending",
		step2Status: "Pending",
		step3Status: "Pending",
	},
};
const ics = buildReminderICS([reminder]);
const unfolded = ics.replace(/\r\n /g, "");

describe("calendar file", () => {
	it("has a valid UTC stamp and an all-day date", () => {
		expect(ics).toMatch(/\r\nDTSTAMP:\d{8}T\d{6}Z\r\n/);
		expect(ics).toContain("\r\nDTSTART;VALUE=DATE:20260118\r\n");
	});

	it("keeps every line within 75 bytes and ends with a line break", () => {
		for (const line of ics.split("\r\n")) {
			expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
		}
		expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
	});

	it("keeps the text, escaped", () => {
		expect(unfolded).toContain("SUMMARY:Follow up: Παράδειγμα\\, Α.Ε. — Developer\\; Web");
		expect(unfolded).toContain("Πρώτη γραμμή\\nδεύτερη 🚆");
		expect(unfolded).toContain("Status: No reply");
		expect(unfolded.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
	});
});
