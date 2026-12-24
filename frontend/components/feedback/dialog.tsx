"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { focusableIn, wrapFocus } from "@/lib/focus";

// The frame every dialog uses. Render it only while the dialog is open.
// Escape closes it, Tab stays inside, the page behind doesn't scroll, and focus
// returns to the button that opened it.
export function Dialog({
	labelledBy,
	onClose,
	busy = false,
	className = "",
	children,
}: {
	labelledBy: string;
	onClose: () => void;
	/** While saving: Escape does nothing. */
	busy?: boolean;
	className?: string;
	children: ReactNode;
}) {
	const panelRef = useRef<HTMLDivElement>(null);
	// Read while rendering: a field with autoFocus takes the focus before effects run.
	const [opener] = useState(() =>
		typeof document === "undefined"
			? null
			: (document.activeElement as HTMLElement | null),
	);
	const latest = useRef({ onClose, busy });
	useEffect(() => {
		latest.current = { onClose, busy };
	});

	useEffect(() => {
		const panel = panelRef.current;
		if (panel && !panel.contains(document.activeElement)) {
			(
				panel.querySelector<HTMLElement>("[data-initial-focus]") ?? panel
			).focus();
		}

		const { overflow } = document.body.style;
		document.body.style.overflow = "hidden";

		function onKeyDown(event: KeyboardEvent) {
			if (event.defaultPrevented || event.isComposing || !panel) {
				return;
			}
			if (event.key === "Escape" && !latest.current.busy) {
				event.preventDefault();
				latest.current.onClose();
			}
			if (event.key === "Tab") {
				const target = wrapFocus(
					focusableIn(panel),
					document.activeElement as HTMLElement | null,
					event.shiftKey,
				);
				// Shift+Tab from the panel itself also has to stay inside.
				if (target && !(document.activeElement === panel && !event.shiftKey)) {
					event.preventDefault();
					target.focus();
				}
			}
		}
		document.addEventListener("keydown", onKeyDown);

		return () => {
			document.removeEventListener("keydown", onKeyDown);
			document.body.style.overflow = overflow;
			// After a delete the opener is gone: continue from the page content.
			// Wait for the page to update first.
			window.setTimeout(() => {
				if (document.querySelector('[aria-modal="true"]')) {
					return;
				}
				if (opener?.isConnected && opener !== document.body) {
					opener.focus();
				} else {
					document.querySelector<HTMLElement>("main")?.focus();
				}
			});
		};
	}, [opener]);

	return (
		<div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
			<div
				ref={panelRef}
				role="dialog"
				aria-modal="true"
				aria-labelledby={labelledBy}
				tabIndex={-1}
				className={`outline-none ${className}`}
			>
				{children}
			</div>
		</div>
	);
}
