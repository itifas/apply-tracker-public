"use client";

import { Download, Upload } from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";
import { ConfirmationModal } from "@/components/feedback/confirmation-modal";
import { SettingsRow } from "@/components/settings/settings-row";
import { secondaryButton } from "@/components/ui/styles";
import { useToast } from "@/components/feedback/toast";
import { BACKUP_TOO_LARGE, MAX_BACKUP_BYTES, backupFileName, parseBackup } from "@/lib/backup";
import { downloadFile } from "@/lib/download";
import { plural } from "@/lib/labels";
import { errorText } from "@/lib/send";

type PendingRestore = {
	fileName: string;
	text: string;
	applications: number;
	reminders: number;
};

// Settings > Data & Privacy: download one backup file, or restore one.
// Restoring replaces what's in the tracker, so it asks first and shows what
// the file holds.
export function BackupRestore() {
	const toast = useToast();
	const inputRef = useRef<HTMLInputElement>(null);
	const [pending, setPending] = useState<PendingRestore | null>(null);
	const [restoring, setRestoring] = useState(false);

	async function downloadBackup() {
		try {
			await downloadFile("/api/backup", backupFileName());
			toast.success("Backup downloaded", {
				description: "Keep the file somewhere safe. Restore it here at any time.",
			});
		} catch (reason) {
			toast.error("Backup failed", { description: errorText(reason) });
		}
	}

	async function chooseFile(event: ChangeEvent<HTMLInputElement>) {
		const file = event.target.files?.[0];
		event.target.value = "";
		if (!file) return;

		if (file.size > MAX_BACKUP_BYTES) {
			toast.error("Can't restore this file", {
				description: BACKUP_TOO_LARGE,
			});
			return;
		}

		const text = await file.text();
		let data: unknown = null;
		try {
			data = JSON.parse(text);
		} catch {
			// parseBackup reports it below.
		}
		const plan = parseBackup(data);
		if (!plan.ok) {
			toast.error("Can't restore this file", { description: plan.error });
			return;
		}
		setPending({
			fileName: file.name,
			text,
			applications: plan.applications.length,
			reminders: plan.reminderCount,
		});
	}

	async function confirmRestore() {
		if (!pending) return;
		setRestoring(true);
		try {
			const response = await fetch("/api/backup", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: pending.text,
			});
			const result = (await response.json().catch(() => null)) as {
				restoredApplications?: number;
				error?: string;
			} | null;
			if (!response.ok) {
				toast.error("Nothing was restored", {
					description: result?.error ?? "Please try again.",
				});
				return;
			}
			toast.success("Backup restored", {
				description: `${plural(result?.restoredApplications ?? 0, "application")} restored.`,
			});
			setPending(null);
		} catch {
			toast.error("Nothing was restored", {
				description: "Please check your connection and try again.",
			});
		} finally {
			setRestoring(false);
		}
	}

	return (
		<>
			<SettingsRow
				title="Back up"
				description="One file with every application, note and follow-up."
			>
				<button
					type="button"
					onClick={downloadBackup}
					className={secondaryButton}
				>
					<Download size={16} aria-hidden="true" />
					Download backup
				</button>
			</SettingsRow>
			<SettingsRow
				title="Restore from backup"
				description="Replaces what's in the tracker with a backup file. It shows what's in the file and asks first."
			>
				<button
					type="button"
					onClick={() => inputRef.current?.click()}
					className={secondaryButton}
				>
					<Upload size={16} aria-hidden="true" />
					Choose file
				</button>
				<input
					ref={inputRef}
					type="file"
					accept="application/json,.json"
					className="hidden"
					aria-label="Backup file to restore"
					onChange={chooseFile}
				/>
				<ConfirmationModal
					isOpen={Boolean(pending)}
					title="Restore this backup?"
					confirmLabel="Replace and restore"
					isLoading={restoring}
					onCancel={() => setPending(null)}
					onConfirm={confirmRestore}
				>
					{pending && (
						<>
							<p>
								<span className="font-medium text-textMain">{pending.fileName}</span>{" "}
								has {plural(pending.applications, "application")} and{" "}
								{plural(pending.reminders, "follow-up")}.
							</p>
							<p className="mt-2">
								Everything currently in your tracker will be replaced. If you
								might need it, cancel and download a backup first.
							</p>
						</>
					)}
				</ConfirmationModal>
			</SettingsRow>
		</>
	);
}
