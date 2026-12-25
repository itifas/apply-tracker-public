"use client";

import { FormEvent, useState } from "react";
import { Loader2, X } from "lucide-react";
import { ApplicationFields } from "@/components/applications/application-fields";
import { Dialog } from "@/components/feedback/dialog";
import { useToast } from "@/components/feedback/toast";
import {
	iconButton,
	panel,
	panelTitle,
	primaryButton,
	secondaryButton,
} from "@/components/ui/styles";
import { errorText, send } from "@/lib/send";
import { dayKey } from "@/lib/utils/date";
import type { ApplicationRecord } from "@/types/application";

export function EditApplication({
	application,
	onClose,
	onSaved,
}: {
	application: ApplicationRecord;
	onClose: () => void;
	onSaved: () => void;
}) {
	const toast = useToast();
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);

	async function save(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const values = Object.fromEntries(new FormData(event.currentTarget));
		// The form only knows the day. Leave the saved time alone if it's the same.
		if (values.dateApplied === dayKey(application.dateApplied)) {
			delete values.dateApplied;
		}
		setSaving(true);
		setError(null);
		try {
			await send("PUT", `/api/applications/${application.id}`, values);
			toast.success("Application saved");
			onSaved();
			onClose();
		} catch (reason) {
			setError(errorText(reason));
			setSaving(false);
		}
	}

	return (
		<Dialog
			labelledBy="edit-application-title"
			onClose={onClose}
			busy={saving}
			className={`${panel} flex max-h-[90dvh] w-full max-w-3xl flex-col shadow-panel`}
		>
			<div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4 sm:px-8">
				<div className="min-w-0">
					<h2 id="edit-application-title" className={panelTitle}>
						Edit application
					</h2>
					<p className="mt-1 truncate text-sm text-textSoft">
						{application.company}, {application.roleTitle}
					</p>
				</div>
				<button
					type="button"
					onClick={onClose}
					disabled={saving}
					aria-label="Close"
					className={`${iconButton} -mr-2`}
				>
					<X size={18} />
				</button>
			</div>
			<form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
				<fieldset
					disabled={saving}
					className="min-h-0 min-w-0 flex-1 overflow-y-auto px-5 py-6 sm:px-8"
				>
					<legend className="sr-only">Application</legend>
					<ApplicationFields application={application} />
				</fieldset>
				<div className="border-t border-border px-5 py-4 sm:px-8">
					{error && (
						<p role="alert" className="mb-3 text-sm font-semibold text-danger">
							Not saved. {error}
						</p>
					)}
					<div className="flex justify-end gap-2">
						<button
							type="button"
							onClick={onClose}
							disabled={saving}
							className={secondaryButton}
						>
							Cancel
						</button>
						<button type="submit" disabled={saving} className={primaryButton}>
							{saving && <Loader2 size={16} className="animate-spin" />}
							Save changes
						</button>
					</div>
				</div>
			</form>
		</Dialog>
	);
}
