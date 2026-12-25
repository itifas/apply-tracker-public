"use client";

import { useState } from "react";
import { ConfirmationModal } from "@/components/feedback/confirmation-modal";
import { useToast } from "@/components/feedback/toast";
import { errorText, send } from "@/lib/send";
import type { ApplicationRecord } from "@/types/application";

/** Asks first, then deletes. Render it while an application is chosen. */
export function DeleteApplication({
	application,
	onClose,
	onDeleted,
}: {
	application: ApplicationRecord;
	onClose: () => void;
	onDeleted: () => void;
}) {
	const toast = useToast();
	const [deleting, setDeleting] = useState(false);

	async function confirm() {
		setDeleting(true);
		try {
			await send("DELETE", `/api/applications/${application.id}`);
			toast.success("Application deleted", {
				description: `${application.company} was removed.`,
			});
			onDeleted();
			onClose();
		} catch (reason) {
			toast.error("Nothing was deleted", { description: errorText(reason) });
			setDeleting(false);
		}
	}

	return (
		<ConfirmationModal
			isOpen
			title="Delete this application?"
			confirmLabel="Delete application"
			isLoading={deleting}
			onCancel={onClose}
			onConfirm={confirm}
		>
			{application.company}, {application.roleTitle} and its follow-ups will be
			removed. This can&apos;t be undone.
		</ConfirmationModal>
	);
}
