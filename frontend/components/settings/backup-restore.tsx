"use client";

import { Download, Upload } from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";
import { ConfirmationModal } from "@/components/feedback/confirmation-modal";
import { useToast } from "@/components/feedback/toast";
import { MAX_BACKUP_BYTES, backupFileName, parseBackup } from "@/lib/backup";

const rowClass =
	"flex w-full items-center justify-between rounded-lg border border-border p-3 transition-colors hover:bg-surfaceAlt";

type PendingRestore = {
	fileName: string;
	text: string;
	applications: number;
	reminders: number;
};

function plural(count: number, word: string) {
	return `${count} ${word}${count === 1 ? "" : "s"}`;
}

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
			const response = await fetch("/api/backup");
			if (!response.ok) throw new Error();
			const url = URL.createObjectURL(await response.blob());
			const link = document.createElement("a");
			link.href = url;
			link.download = backupFileName();
			link.click();
			URL.revokeObjectURL(url);
			toast.success("Backup downloaded", {
				description: "Keep the file somewhere safe. Restore it here at any time.",
			});
		} catch {
			toast.error("Backup failed", { description: "Please try again." });
		}
	}

	async function chooseFile(event: ChangeEvent<HTMLInputElement>) {
		const file = event.target.files?.[0];
		event.target.value = "";
		if (!file) return;

		if (file.size > MAX_BACKUP_BYTES) {
			toast.error("Can't restore this file", {
				description: "The backup file is too large (limit 5 MB).",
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
			<button type="button" onClick={downloadBackup} className={rowClass}>
				<div className="flex items-center gap-3">
					<Download className="text-textSoft" size={20} aria-hidden="true" />
					<div className="text-left">
						<p className="text-sm font-medium text-textMain">Back up</p>
						<p className="text-xs text-textSoft">
							One file with every application, note and follow-up
						</p>
					</div>
				</div>
				<span className="text-sm font-medium text-primary">Download</span>
			</button>

			<button
				type="button"
				onClick={() => inputRef.current?.click()}
				className={rowClass}
			>
				<div className="flex items-center gap-3">
					<Upload className="text-textSoft" size={20} aria-hidden="true" />
					<div className="text-left">
						<p className="text-sm font-medium text-textMain">
							Restore from backup
						</p>
						<p className="text-xs text-textSoft">
							Replace what&apos;s in the tracker with a backup file
						</p>
					</div>
				</div>
				<span className="text-sm font-medium text-primary">Choose file</span>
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
		</>
	);
}
