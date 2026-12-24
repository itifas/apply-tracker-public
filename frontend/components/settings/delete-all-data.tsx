"use client";

import { Trash2 } from "lucide-react";
import { useCallback, useState } from "react";
import { ConfirmationModal } from "@/components/feedback/confirmation-modal";
import { useToast } from "@/components/feedback/toast";

const CONFIRM_WORD = "DELETE";

// Settings > Data & Privacy > Delete all data. Asks the person to type
// DELETE before anything is removed; the server checks the word too.
export function DeleteAllData() {
	const toast = useToast();
	const [open, setOpen] = useState(false);
	const [typed, setTyped] = useState("");
	const [deleting, setDeleting] = useState(false);

	const close = useCallback(() => {
		setOpen(false);
		setTyped("");
	}, []);

	async function confirm() {
		setDeleting(true);
		try {
			const response = await fetch("/api/data", {
				method: "DELETE",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ confirm: typed.trim() }),
			});
			const result = (await response.json().catch(() => null)) as {
				deletedApplications?: number;
				error?: string;
			} | null;
			if (!response.ok) {
				toast.error("Nothing was deleted", {
					description: result?.error ?? "Please try again.",
				});
				return;
			}
			const count = result?.deletedApplications ?? 0;
			toast.success("All data deleted", {
				description: `${count} ${count === 1 ? "application" : "applications"} and their follow-ups were removed.`,
			});
			close();
		} catch {
			toast.error("Nothing was deleted", {
				description: "Please check your connection and try again.",
			});
		} finally {
			setDeleting(false);
		}
	}

	return (
		<>
			<button
				type="button"
				onClick={() => setOpen(true)}
				className="flex w-full items-center justify-between rounded-lg border-2 border-red-200 bg-red-50 p-3 transition-colors hover:bg-red-100 dark:border-red-800 dark:bg-red-950/30 dark:hover:bg-red-900/30"
			>
				<div className="flex items-center gap-3">
					<Trash2 className="text-red-700 dark:text-red-300" size={20} aria-hidden="true" />
					<div className="text-left">
						<p className="text-sm font-medium text-textMain">Delete all data</p>
						<p className="text-xs text-red-700 dark:text-red-300">
							Permanently delete all applications and follow-ups
						</p>
					</div>
				</div>
				<span className="text-sm font-medium text-red-700 dark:text-red-300">
					Delete
				</span>
			</button>

			<ConfirmationModal
				isOpen={open}
				title="Delete all data?"
				confirmLabel="Delete everything"
				isLoading={deleting}
				confirmDisabled={typed.trim() !== CONFIRM_WORD}
				onCancel={close}
				onConfirm={confirm}
			>
				<p>
					This permanently deletes every application and follow-up reminder in
					your tracker. It can&apos;t be undone, so export your data first if
					you want a copy.
				</p>
				<label
					htmlFor="delete-all-confirm"
					className="mt-4 block font-medium text-textMain"
				>
					Type {CONFIRM_WORD} to confirm
				</label>
				<input
					id="delete-all-confirm"
					type="text"
					value={typed}
					onChange={(event) => setTyped(event.target.value)}
					autoComplete="off"
					autoCapitalize="characters"
					spellCheck={false}
					autoFocus
					className="mt-2 w-full rounded-lg border border-border bg-background px-3 py-2 font-mono text-textMain focus:outline-none focus:ring-2 focus:ring-primary"
				/>
			</ConfirmationModal>
		</>
	);
}
