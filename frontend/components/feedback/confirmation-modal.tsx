"use client";

import { Loader2 } from "lucide-react";
import { ReactNode, useId } from "react";
import { Dialog } from "@/components/feedback/dialog";

type ConfirmationModalProps = {
	isOpen: boolean;
	title: string;
	children: ReactNode;
	confirmLabel: string;
	cancelLabel?: string;
	isLoading?: boolean;
	/** Keeps the confirm button disabled, e.g. until a word is typed. */
	confirmDisabled?: boolean;
	onCancel: () => void;
	onConfirm: () => void;
};

export function ConfirmationModal({
	isOpen,
	title,
	children,
	confirmLabel,
	cancelLabel = "Cancel",
	isLoading = false,
	confirmDisabled = false,
	onCancel,
	onConfirm,
}: ConfirmationModalProps) {
	const titleId = useId();

	if (!isOpen) {
		return null;
	}

	return (
		<Dialog
			labelledBy={titleId}
			onClose={onCancel}
			busy={isLoading}
			className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-border bg-card p-5 text-textMain shadow-panel sm:p-6"
		>
			<h2 id={titleId} className="text-lg font-semibold">
				{title}
			</h2>
			<div className="mt-2 text-sm leading-6 text-textSoft">{children}</div>
			<div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
				<button
					type="button"
					data-initial-focus
					onClick={onCancel}
					className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium text-textMain transition-colors hover:bg-surfaceAlt disabled:opacity-70"
					disabled={isLoading}
				>
					{cancelLabel}
				</button>
				<button
					type="button"
					onClick={onConfirm}
					className="inline-flex items-center justify-center gap-2 rounded-xl bg-danger px-4 py-2 text-sm font-medium text-onPrimary transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
					disabled={isLoading || confirmDisabled}
				>
					{isLoading && <Loader2 size={16} className="animate-spin" />}
					{confirmLabel}
				</button>
			</div>
		</Dialog>
	);
}
