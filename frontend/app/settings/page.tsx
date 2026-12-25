"use client";

import Link from "next/link";
import { Download } from "lucide-react";
import { InProgressBadge } from "@/components/feedback/in-progress";
import { useToast } from "@/components/feedback/toast";
import { AppShell } from "@/components/layout/app-shell";
import { Appearance } from "@/components/settings/appearance";
import { BackupRestore } from "@/components/settings/backup-restore";
import { DeleteAllData } from "@/components/settings/delete-all-data";
import { SettingsRow } from "@/components/settings/settings-row";
import { PageHeader } from "@/components/ui/page-header";
import {
	panel,
	panelPadding,
	panelTitle,
	secondaryButton,
	textLink,
} from "@/components/ui/styles";
import { downloadFile } from "@/lib/download";
import { errorText } from "@/lib/send";

export default function SettingsPage() {
	const toast = useToast();

	async function exportCSV() {
		try {
			await downloadFile("/api/export/csv", "apply-tracker-export.csv");
		} catch (reason) {
			toast.error("Export failed", { description: errorText(reason) });
		}
	}

	return (
		<AppShell>
			<div className="mx-auto max-w-4xl">
				<PageHeader title="Settings" />
				<div className="space-y-6">
					<Appearance />

					<section className={`${panel} ${panelPadding}`}>
						<h2 className={panelTitle}>Your data</h2>
						<ul className="mt-3 divide-y divide-border">
							<BackupRestore />
							<SettingsRow
								title="Export to a spreadsheet"
								description="A CSV file with your applications, for Excel or Google Sheets. It has no follow-ups."
							>
								<button
									type="button"
									onClick={exportCSV}
									className={secondaryButton}
								>
									<Download size={16} aria-hidden="true" />
									Export CSV
								</button>
							</SettingsRow>
							<DeleteAllData />
						</ul>
					</section>

					<section className={`${panel} ${panelPadding}`}>
						<h2 className={panelTitle}>Connections</h2>
						<ul className="mt-3 divide-y divide-border">
							<SettingsRow
								title="Email"
								description="Read job emails and update your applications."
							>
								<InProgressBadge />
							</SettingsRow>
							<SettingsRow
								title="Google and Outlook calendar"
								description={
									<>
										Until then, download a calendar file from{" "}
										<Link href="/reminders" className={textLink}>
											Follow-ups
										</Link>
										.
									</>
								}
							>
								<InProgressBadge />
							</SettingsRow>
						</ul>
					</section>
				</div>
			</div>
		</AppShell>
	);
}
