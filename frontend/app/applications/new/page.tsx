"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { ApplicationFields } from "@/components/applications/application-fields";
import { BackToList } from "@/components/applications/back-to-list";
import { useToast } from "@/components/feedback/toast";
import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/ui/page-header";
import { panel, panelPadding, primaryButton } from "@/components/ui/styles";
import { applicationHref } from "@/lib/demo/config";
import { errorText, send } from "@/lib/send";
import type { ApplicationRecord } from "@/types/application";

export default function NewApplicationPage() {
	const router = useRouter();
	const toast = useToast();
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);

	async function add(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const values = Object.fromEntries(new FormData(event.currentTarget));
		setSaving(true);
		setError(null);

		let created: ApplicationRecord;
		try {
			created = await send<ApplicationRecord>("POST", "/api/applications", values);
		} catch (reason) {
			setError(errorText(reason));
			setSaving(false);
			return;
		}

		// The date also has to show up under Follow-ups.
		if (values.nextFollowUp) {
			try {
				await send("POST", "/api/reminders", {
					applicationId: created.id,
					reminderDate: values.nextFollowUp,
					reminderType: "Custom",
				});
			} catch (reason) {
				toast.warning("The follow-up wasn't added", {
					description: errorText(reason),
				});
			}
		}
		toast.success("Application added");
		router.push(applicationHref(created.id));
	}

	return (
		<AppShell>
			<div className="mx-auto max-w-4xl">
				<BackToList />
				<PageHeader title="Add application" />
				<form onSubmit={add} className={`${panel} ${panelPadding}`}>
					<fieldset disabled={saving} className="min-w-0">
						<legend className="sr-only">Application</legend>
						<ApplicationFields />
					</fieldset>
					{error && (
						<p role="alert" className="mt-6 text-sm font-semibold text-danger">
							Not added. {error}
						</p>
					)}
					<button
						type="submit"
						disabled={saving}
						className={`${primaryButton} mt-6 w-full sm:w-auto`}
					>
						{saving && <Loader2 size={16} className="animate-spin" />}
						Add application
					</button>
				</form>
			</div>
		</AppShell>
	);
}
