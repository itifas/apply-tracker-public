"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useToast } from "@/components/feedback/toast";
import {
	field,
	panel,
	panelPadding,
	panelTitle,
	primaryButton,
	secondaryButton,
} from "@/components/ui/styles";
import { errorText, send } from "@/lib/send";

type ImportSummary = {
	created: number;
	skipped: number;
	duplicates?: number;
	errors?: Array<{ lineNumber: number; reason: string }>;
};

const SHOWN_ERRORS = 5;

export function ImportCsv({
	onClose,
	onImported,
}: {
	onClose: () => void;
	onImported: () => void;
}) {
	const toast = useToast();
	const [csvData, setCsvData] = useState("");
	const [importing, setImporting] = useState(false);

	async function importRows() {
		if (!csvData.trim()) {
			toast.warning("Paste some rows first");
			return;
		}
		setImporting(true);
		try {
			const summary = await send<ImportSummary>("POST", "/api/import/csv", {
				csvData,
			});
			showSummary(summary);
			onImported();
			onClose();
		} catch (reason) {
			toast.error("Nothing was imported", { description: errorText(reason) });
			setImporting(false);
		}
	}

	function showSummary({ created, skipped, duplicates = 0, errors = [] }: ImportSummary) {
		const hasIssues = skipped > duplicates || errors.length > 0;
		toast[hasIssues ? "warning" : "success"](
			hasIssues ? "Imported, but some rows had problems" : "Import finished",
			{
				description: (
					<div className="space-y-2">
						<div>
							<p>Added: {created}</p>
							<p>Skipped: {skipped}</p>
							{duplicates > 0 && <p>Already in the tracker: {duplicates}</p>}
						</div>
						{errors.length > 0 && (
							<ul className="list-disc space-y-1 pl-4">
								{errors.slice(0, SHOWN_ERRORS).map((error) => (
									<li key={`${error.lineNumber}-${error.reason}`}>
										Line {error.lineNumber}: {error.reason}
									</li>
								))}
							</ul>
						)}
						{errors.length > SHOWN_ERRORS && (
							<p>and {errors.length - SHOWN_ERRORS} more</p>
						)}
					</div>
				),
				duration: hasIssues ? 9000 : 5000,
			},
		);
	}

	return (
		<section className={`${panel} ${panelPadding} mb-6`}>
			<h2 id="import-title" className={panelTitle}>
				Import from CSV
			</h2>
			<p id="import-help" className="mt-1 text-sm text-textSoft">
				Paste rows from a spreadsheet, with the column names in the first row.
			</p>
			<textarea
				aria-labelledby="import-title"
				aria-describedby="import-help"
				value={csvData}
				onChange={(event) => setCsvData(event.target.value)}
				disabled={importing}
				rows={6}
				autoFocus
				spellCheck={false}
				placeholder="company,roleTitle,dateApplied"
				className={`${field} mt-4 font-mono`}
			/>
			<div className="mt-4 flex flex-wrap gap-2">
				<button
					type="button"
					onClick={importRows}
					disabled={importing}
					className={primaryButton}
				>
					{importing && <Loader2 size={16} className="animate-spin" />}
					Import rows
				</button>
				<button
					type="button"
					onClick={onClose}
					disabled={importing}
					className={secondaryButton}
				>
					Cancel
				</button>
			</div>
		</section>
	);
}
