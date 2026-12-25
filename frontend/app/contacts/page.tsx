"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { ContactInfo } from "@/components/applications/contact-info";
import { StatusBadge } from "@/components/applications/status-badge";
import { AppShell } from "@/components/layout/app-shell";
import { ErrorNotice, LoadingNotice } from "@/components/ui/notices";
import { PageHeader } from "@/components/ui/page-header";
import { field, panel, panelTitle } from "@/components/ui/styles";
import { listContacts, matchesContact, type Contact } from "@/lib/contacts";
import { applicationHref } from "@/lib/demo/config";
import { plural } from "@/lib/labels";

export default function ContactsPage() {
	const [contacts, setContacts] = useState<Contact[]>([]);
	const [state, setState] = useState<"loading" | "ready" | "error">("loading");
	const [query, setQuery] = useState("");

	const load = useCallback(async () => {
		try {
			const response = await fetch("/api/applications");
			if (!response.ok) {
				throw new Error();
			}
			setContacts(listContacts(await response.json()));
			setState("ready");
		} catch {
			setState("error");
		}
	}, []);

	useEffect(() => {
		void load();
	}, [load]);

	const shown = contacts.filter((contact) => matchesContact(contact, query));

	return (
		<AppShell>
			<div className="mx-auto max-w-6xl">
				<PageHeader
					title="Contacts"
					description={
						<span role="status">
							{state !== "ready"
								? "\u00a0"
								: query.trim()
									? `${shown.length} of ${plural(contacts.length, "person", "people")}`
									: plural(contacts.length, "person", "people")}
						</span>
					}
				/>
				{state === "loading" && (
					<LoadingNotice>Loading your contacts…</LoadingNotice>
				)}
				{state === "error" && (
					<ErrorNotice
						title="We couldn't load your contacts."
						onRetry={load}
					/>
				)}
				{state === "ready" && contacts.length === 0 && (
					<div className={`${panel} px-5 py-12 sm:px-8`}>
						<h2 className={panelTitle}>No contacts yet</h2>
						<p className="mt-1 text-textSoft">
							Fill in the contact person of an application and they show up
							here.
						</p>
					</div>
				)}
				{state === "ready" && contacts.length > 0 && (
					<>
						<div className="relative mb-4 max-w-md">
							<Search
								size={16}
								aria-hidden="true"
								className="absolute left-3 top-1/2 -translate-y-1/2 text-textSoft"
							/>
							<input
								type="search"
								aria-label="Search contacts"
								placeholder="Name, company or email"
								value={query}
								onChange={(event) => setQuery(event.target.value)}
								className={`${field} !pl-9`}
							/>
						</div>
						{shown.length === 0 ? (
							<p className="py-8 text-textSoft">Nobody matches.</p>
						) : (
							<ul className={`${panel} divide-y divide-border`}>
								{shown.map((contact) => (
									<ContactRow key={contact.key} contact={contact} />
								))}
							</ul>
						)}
					</>
				)}
			</div>
		</AppShell>
	);
}

function ContactRow({ contact }: { contact: Contact }) {
	return (
		<li className="grid gap-x-8 gap-y-3 px-5 py-5 sm:px-8 md:grid-cols-2">
			<div className="min-w-0 break-words">
				<h2 className="text-lg font-bold text-textMain">
					{contact.name ?? "No name"}
				</h2>
				{contact.info && (
					<p className="text-textSoft">
						<ContactInfo info={contact.info} />
					</p>
				)}
			</div>
			<ul className="min-w-0 space-y-2">
				{contact.applications.map((app) => (
					<li key={app.id} className="flex items-center justify-between gap-4">
						<Link
							href={applicationHref(app.id)}
							className="group min-w-0 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-primary"
						>
							<span className="block truncate font-semibold text-textMain group-hover:text-primary">
								{app.company}
							</span>
							<span className="block truncate text-sm text-textSoft">
								{app.roleTitle}
							</span>
						</Link>
						<StatusBadge status={app.finalStatus} />
					</li>
				))}
			</ul>
		</li>
	);
}
