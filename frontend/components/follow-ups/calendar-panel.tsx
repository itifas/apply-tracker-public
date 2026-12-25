"use client";

import { CalendarDays } from "lucide-react";
import { InProgressBadge } from "@/components/feedback/in-progress";
import { useToast } from "@/components/feedback/toast";
import {
	panel,
	panelPadding,
	panelTitle,
	secondaryButton,
} from "@/components/ui/styles";
import { downloadFile } from "@/lib/download";
import { errorText } from "@/lib/send";

/** The calendar file works today; syncing with a calendar account doesn't. */
export function CalendarPanel() {
	const toast = useToast();

	async function download() {
		try {
			await downloadFile("/api/export/ics", "apply-tracker-reminders.ics");
		} catch (reason) {
			toast.error("Download failed", { description: errorText(reason) });
		}
	}

	return (
		<section className={`${panel} ${panelPadding}`}>
			<h2 className={panelTitle}>Follow-ups in your calendar</h2>
			<p className="mt-2 text-sm text-textSoft">
				Download your open follow-ups as a file for Google, Outlook or Apple
				Calendar. Later changes need a new download.
			</p>
			<button
				type="button"
				onClick={download}
				className={`${secondaryButton} mt-4`}
			>
				<CalendarDays size={16} aria-hidden="true" />
				Download calendar file
			</button>
			<div className="mt-6 border-t border-border pt-5">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<h3 className="font-bold text-textMain">
						Google and Outlook sync
					</h3>
					<InProgressBadge />
				</div>
				<p className="mt-1 text-sm text-textSoft">
					Follow-ups will show up in your calendar by themselves.
				</p>
			</div>
		</section>
	);
}
