import { describe, expect, it } from "vitest";
import { parseApplicationChanges, parseNewApplication } from "@/lib/application-input";

const valid = { company: " Example Corp ", roleTitle: "Developer", dateApplied: "2026-01-15" };

describe("parseNewApplication", () => {
	it("fills in what is empty", () => {
		const result = parseNewApplication({ ...valid, notes: "  ", location: "Λευκωσία", nextFollowUp: "" });
		expect(result).toEqual({
			ok: true,
			data: expect.objectContaining({
				company: "Example Corp",
				notes: null,
				location: "Λευκωσία",
				nextFollowUp: null,
				step1Status: "Pending",
			}),
		});
	});

	it("refuses missing and invalid fields with a reason", () => {
		for (const [change, reason] of [
			[{ company: "" }, /required/],
			[{ company: "   " }, /required/],
			[{ dateApplied: undefined }, /required/],
			[{ dateApplied: "yesterday-ish" }, /date applied/],
			[{ nextFollowUp: "32/13/2026" }, /next follow-up/],
			[{ step2Status: "Maybe" }, /step/],
			[{ applicationLink: "javascript:alert(1)" }, /web address/],
		] as const) {
			const result = parseNewApplication({ ...valid, ...change });
			expect(!result.ok && result.error, JSON.stringify(change)).toMatch(reason);
		}
	});
});

describe("parseApplicationChanges", () => {
	it("only touches the fields that were sent", () => {
		expect(parseApplicationChanges({ step1Status: "Passed" })).toEqual({ ok: true, data: { step1Status: "Passed" } });
	});

	it("can empty optional fields, but not the company", () => {
		expect(parseApplicationChanges({ notes: "", nextFollowUp: null })).toEqual({ ok: true, data: { notes: null, nextFollowUp: null } });
		expect(parseApplicationChanges({ company: "" }).ok).toBe(false);
	});
});
