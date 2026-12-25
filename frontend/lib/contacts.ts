import type { ApplicationRecord } from "@/types/application";

export type Contact = {
	key: string;
	name: string | null;
	/** Email, phone or link, as typed. */
	info: string | null;
	applications: ApplicationRecord[];
};

const normal = (value: string | null) =>
	(value ?? "").trim().toLowerCase().replace(/\s+/g, " ");

/**
 * The people from all applications. The same contact details mean the same
 * person; without details, the same name at the same company does.
 */
export function listContacts(applications: ApplicationRecord[]): Contact[] {
	const contacts = new Map<string, Contact>();
	for (const app of applications) {
		const name = app.contactPerson?.trim() || null;
		const info = app.contactInfo?.trim() || null;
		if (!name && !info) {
			continue;
		}
		const key = info
			? `info:${normal(info)}`
			: `name:${normal(name)}:${normal(app.company)}`;
		const contact = contacts.get(key);
		if (contact) {
			contact.name ??= name;
			contact.applications.push(app);
		} else {
			contacts.set(key, { key, name, info, applications: [app] });
		}
	}
	const label = (contact: Contact) => contact.name ?? contact.info ?? "";
	return Array.from(contacts.values()).sort((a, b) =>
		label(a).localeCompare(label(b)),
	);
}

export function matchesContact(contact: Contact, query: string) {
	const wanted = normal(query);
	return [
		contact.name,
		contact.info,
		...contact.applications.flatMap((app) => [app.company, app.roleTitle]),
	].some((value) => normal(value).includes(wanted));
}
