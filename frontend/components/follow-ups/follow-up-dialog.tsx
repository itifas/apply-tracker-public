"use client";

import { ReminderType } from "@prisma/client";
import { Loader2 } from "lucide-react";
import { FormEvent, useState } from "react";
import { todayInput } from "@/components/applications/application-fields";
import { Dialog } from "@/components/feedback/dialog";
import { useToast } from "@/components/feedback/toast";
import {
	field,
	fieldLabel,
	panel,
	panelTitle,
	primaryButton,
	secondaryButton,
} from "@/components/ui/styles";
import { REMINDER_LABELS } from "@/lib/labels";
import { errorText, send } from "@/lib/send";
import { dayKey } from "@/lib/utils/date";
import type { FollowUp } from "@/types/application";

/** Adds a follow-up, or edits the given one. */
export function FollowUpDialog({
	followUp,
	applications = [],
	onClose,
	onSaved,
}: {
	followUp?: FollowUp;
	/** The applications to choose from when adding. */
	applications?: Array<{ id: string; company: string; roleTitle: string }>;
	onClose: () => void;
	onSaved: () => void;
}) {
	const toast = useToast();
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);

	async function save(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const values = Object.fromEntries(new FormData(event.currentTarget));
		setSaving(true);
		setError(null);
		try {
			if (followUp) {
				await send("PATCH", `/api/reminders/${followUp.id}`, values);
			} else {
				await send("POST", "/api/reminders", values);
			}
			toast.success(followUp ? "Follow-up saved" : "Follow-up added");
			onSaved();
			onClose();
		} catch (reason) {
			setError(errorText(reason));
			setSaving(false);
		}
	}

	return (
		<Dialog
			labelledBy="follow-up-title"
			onClose={onClose}
			busy={saving}
			className={`${panel} max-h-[90dvh] w-full max-w-md overflow-y-auto p-5 shadow-panel sm:p-6`}
		>
			<h2 id="follow-up-title" className={panelTitle}>
				{followUp ? "Edit follow-up" : "Add follow-up"}
			</h2>
			{followUp && (
				<p className="mt-1 truncate text-sm text-textSoft">
					{followUp.company}, {followUp.roleTitle}
				</p>
			)}
			<form onSubmit={save} className="mt-5">
				<fieldset disabled={saving} className="min-w-0 space-y-5">
					<legend className="sr-only">Follow-up</legend>
					{!followUp && (
						<label className="block">
							<span className={fieldLabel}>Application</span>
							<select name="applicationId" required className={field}>
								{applications.map((app) => (
									<option key={app.id} value={app.id}>
										{app.company}, {app.roleTitle}
									</option>
								))}
							</select>
						</label>
					)}
					<label className="block">
						<span className={fieldLabel}>Date</span>
						<input
							name="reminderDate"
							type="date"
							required
							data-initial-focus
							defaultValue={followUp ? dayKey(followUp.reminderDate) : todayInput()}
							className={field}
						/>
					</label>
					<label className="block">
						<span className={fieldLabel}>Kind</span>
						<select
							name="reminderType"
							defaultValue={followUp?.reminderType ?? ReminderType.Custom}
							className={field}
						>
							{Object.values(ReminderType).map((value) => (
								<option key={value} value={value}>
									{REMINDER_LABELS[value]}
								</option>
							))}
						</select>
					</label>
				</fieldset>
				{error && (
					<p role="alert" className="mt-5 text-sm font-semibold text-danger">
						Not saved. {error}
					</p>
				)}
				<div className="mt-6 flex justify-end gap-2">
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
						{followUp ? "Save changes" : "Add follow-up"}
					</button>
				</div>
			</form>
		</Dialog>
	);
}
