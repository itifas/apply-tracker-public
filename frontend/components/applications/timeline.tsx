import { format, parseISO } from "date-fns";
import type { TimelineEntry } from "@/lib/timeline";
import { formatDate } from "@/lib/utils/date";

const TONES = {
	neutral: "var(--line-applied)",
	good: "var(--line-offer)",
	bad: "var(--line-rejected)",
};

function dateText({ key, date }: TimelineEntry) {
	if (!date) return "No date saved";
	// The day applied has no time; the other entries are moments.
	return key === "applied"
		? formatDate(date)
		: format(parseISO(date), "MMM d, yyyy");
}

/** Stations on a line, newest at the top. */
export function Timeline({ entries }: { entries: TimelineEntry[] }) {
	return (
		<ol className="mt-5">
			{entries.map((entry, index) => (
				<li key={entry.key} className="relative flex gap-4 pb-5 last:pb-0">
					{index < entries.length - 1 && (
						<span
							aria-hidden="true"
							className="absolute bottom-[-6px] left-[6px] top-[6px] w-[2px] bg-border"
						/>
					)}
					<span
						aria-hidden="true"
						className="relative mt-1 h-3.5 w-3.5 shrink-0 rounded-full border-[2.5px] bg-surface"
						style={{ borderColor: TONES[entry.tone] }}
					/>
					<div className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-4">
						<span className="font-semibold text-textMain">{entry.text}</span>
						<span className="text-sm tabular-nums text-textSoft">
							{dateText(entry)}
						</span>
					</div>
				</li>
			))}
		</ol>
	);
}
