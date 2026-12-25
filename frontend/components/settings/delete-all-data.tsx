"use client";

import { Trash2 } from "lucide-react";
import { useCallback, useState } from "react";
import { ConfirmationModal } from "@/components/feedback/confirmation-modal";
import { SettingsRow } from "@/components/settings/settings-row";
import { field, secondaryButton } from "@/components/ui/styles";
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
			<SettingsRow
				title="Delete all data"
				description="Removes every application and follow-up. Download a backup first if you might need them."
			>
				<button
					type="button"
					onClick={() => setOpen(true)}
					className={`${secondaryButton} !text-danger`}
				>
					<Trash2 size={16} aria-hidden="true" />
					Delete all data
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
						your tracker. It can&apos;t be undone, so download a backup first if
						you might need it.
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
						className={`${field} mt-2 font-mono`}
					/>
				</ConfirmationModal>
			</SettingsRow>
		</>
	);
}
