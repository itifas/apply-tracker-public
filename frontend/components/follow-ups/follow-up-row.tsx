import type { ReactNode } from "react";
import { differenceInCalendarDays, format } from "date-fns";
import Link from "next/link";
import { applicationHref } from "@/lib/demo/config";
import { plural, REMINDER_LABELS } from "@/lib/labels";
import { toDay } from "@/lib/utils/date";
import type { FollowUp } from "@/types/application";

function whenText(days: number) {
	if (days < 0) return `${plural(-days, "day")} late`;
	if (days === 0) return "Today";
	return days === 1 ? "Tomorrow" : `In ${days} days`;
}

/** One follow-up in a list, with a yellow signal while it's due. */
export function FollowUpRow({
	followUp,
	today,
	children,
}: {
	followUp: FollowUp;
	today: Date;
	/** Buttons at the end of the row. */
	children?: ReactNode;
}) {
	const date = toDay(followUp.reminderDate);
	const days = differenceInCalendarDays(date, today);
	const due = days <= 0 && !followUp.completed;

	return (
		<li className="relative flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
			{due && (
				<span
					aria-hidden="true"
					className="absolute -left-3 bottom-3 top-3 w-[3px] rounded-full bg-[var(--signal)] sm:-left-4"
				/>
			)}
			<span className="w-[44px] shrink-0 text-center leading-none tabular-nums">
				<span className="block text-[22px] font-extrabold text-textMain">
					{format(date, "d")}
				</span>
				<span className="mt-1 block text-xs text-textSoft">
					{format(date, "MMM")}
				</span>
			</span>
			<Link
				href={applicationHref(followUp.applicationId)}
				className="group min-w-0 flex-1 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-primary"
			>
				<span className="block truncate font-bold text-textMain group-hover:text-primary">
					{followUp.company}
				</span>
				<span className="block truncate text-sm text-textSoft">
					{REMINDER_LABELS[followUp.reminderType]} for {followUp.roleTitle}
				</span>
			</Link>
			<span
				className={`shrink-0 text-right text-sm tabular-nums ${
					due ? "font-bold text-[var(--signal-ink)]" : "text-textSoft"
				}`}
			>
				{followUp.completed ? "Done" : whenText(days)}
			</span>
			{children && (
				<span className="flex w-full items-center justify-end gap-1 sm:w-auto">
					{children}
				</span>
			)}
		</li>
	);
}
