"use client";

import { Loader2 } from "lucide-react";
import { ReactNode, useId } from "react";
import { Dialog } from "@/components/feedback/dialog";
import {
	dangerButton,
	panel,
	panelTitle,
	secondaryButton,
} from "@/components/ui/styles";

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
			className={`${panel} max-h-[90dvh] w-full max-w-md overflow-y-auto p-5 text-textMain shadow-panel sm:p-6`}
		>
			<h2 id={titleId} className={panelTitle}>
				{title}
			</h2>
			<div className="mt-2 text-sm leading-6 text-textSoft">{children}</div>
			<div className="mt-6 flex flex-wrap justify-end gap-2">
				<button
					type="button"
					data-initial-focus
					onClick={onCancel}
					className={secondaryButton}
					disabled={isLoading}
				>
					{cancelLabel}
				</button>
				<button
					type="button"
					onClick={onConfirm}
					className={dangerButton}
					disabled={isLoading || confirmDisabled}
				>
					{isLoading && <Loader2 size={16} className="animate-spin" />}
					{confirmLabel}
				</button>
			</div>
		</Dialog>
	);
}
