import { describe, expect, it } from "vitest";
import { listContacts, matchesContact } from "@/lib/contacts";
import type { ApplicationRecord } from "@/types/application";

const app = (
	company: string,
	contactPerson: string | null,
	contactInfo: string | null,
) => ({ company, roleTitle: "Developer", contactPerson, contactInfo }) as ApplicationRecord;

const summary = (applications: ApplicationRecord[]) =>
	listContacts(applications).map((contact) => [
		contact.name,
		contact.info,
		contact.applications.map((item) => item.company),
	]);

describe("contacts", () => {
	it("puts one person with several applications together", () => {
		expect(
			summary([
				app("Example Corp", null, "Jane@example.com"),
				app("Other Example", "Jane Doe", "jane@example.com "),
			]),
		).toEqual([
			["Jane Doe", "Jane@example.com", ["Example Corp", "Other Example"]],
		]);
	});

	it("keeps people with the same name at different companies apart", () => {
		expect(
			summary([app("B", "Alex", null), app("A", "alex ", null), app("B", "ALEX", " ")]),
		).toEqual([
			["alex", null, ["A"]],
			["Alex", null, ["B", "B"]],
		]);
	});

	it("skips applications without a contact and sorts by name", () => {
		expect(
			summary([app("A", " ", null), app("B", "Zoe", null), app("C", "Άννα", null), app("D", "Ben", null)]).map(
				([name]) => name,
			),
		).toEqual(["Ben", "Zoe", "Άννα"]);
	});

	it("finds by name, details, company or role", () => {
		const [contact] = listContacts([app("Example Corp", "Jane Doe", "+30 210 000 0000")]);
		for (const query of ["jane", "210", "CORP", "develop", ""]) {
			expect(matchesContact(contact, query)).toBe(true);
		}
		expect(matchesContact(contact, "nobody")).toBe(false);
	});
});
