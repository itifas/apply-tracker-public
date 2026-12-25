"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { format } from "date-fns";
import { Plus } from "lucide-react";
import { Bars, MonthColumns } from "@/components/analytics/bars";
import { AppShell } from "@/components/layout/app-shell";
import { ErrorNotice, LoadingNotice } from "@/components/ui/notices";
import { PageHeader } from "@/components/ui/page-header";
import {
	panel,
	panelPadding,
	panelTitle,
	primaryButton,
} from "@/components/ui/styles";
import {
	appliedBetween,
	countByMonth,
	countByStage,
	countByStatus,
	hasInterview,
	hasReply,
	percent,
	ratesBySource,
} from "@/lib/analytics";
import { plural } from "@/lib/labels";
import type { ApplicationRecord } from "@/types/application";

const STATUS_COLORS = {
	Applied: "var(--line-applied)",
	Interviewing: "var(--line-interview)",
	OFFER: "var(--line-offer)",
	Rejected: "var(--line-rejected)",
	Ghosted: "var(--line-ghosted)",
};

export default function AnalyticsPage() {
	const [applications, setApplications] = useState<ApplicationRecord[]>([]);
	const [state, setState] = useState<"loading" | "ready" | "error">("loading");

	const load = useCallback(async () => {
		try {
			const response = await fetch("/api/applications");
			if (!response.ok) {
				throw new Error();
			}
			setApplications(await response.json());
			setState("ready");
		} catch {
			setState("error");
		}
	}, []);

	useEffect(() => {
		void load();
	}, [load]);

	return (
		<AppShell>
			<div className="mx-auto max-w-6xl">
				{state === "loading" && (
					<LoadingNotice>Loading your numbers…</LoadingNotice>
				)}
				{state === "error" && (
					<ErrorNotice title="We couldn't load your numbers." onRetry={load} />
				)}
				{state === "ready" &&
					(applications.length > 0 ? (
						<Numbers applications={applications} />
					) : (
						<>
							<PageHeader
								title="Analytics"
								description="Add an application and your numbers show up here."
							/>
							<Link href="/applications/new" className={primaryButton}>
								<Plus size={16} aria-hidden="true" />
								Add application
							</Link>
						</>
					))}
			</div>
		</AppShell>
	);
}

function Numbers({ applications }: { applications: ApplicationRecord[] }) {
	const total = applications.length;
	const replies = applications.filter(hasReply).length;
	const offers = applications.filter(
		(app) => app.finalStatus === "OFFER",
	).length;
	const interviews = applications.filter(hasInterview).length;
	const period = appliedBetween(applications);
	const months = countByMonth(applications);

	const totals = [
		{ label: "Applications", value: total, detail: "All time" },
		{
			label: "Reply rate",
			value: `${percent(replies, total)}%`,
			detail: `${plural(replies, "reply", "replies")} to ${plural(total, "application")}`,
		},
		{
			label: "Interview rate",
			value: `${percent(interviews, total)}%`,
			detail: `${interviews} passed the screen`,
		},
		{
			label: "Offer rate",
			value: `${percent(offers, total)}%`,
			detail: plural(offers, "offer"),
		},
	];

	return (
		<>
			<PageHeader
				title="Analytics"
				description={
					period &&
					`Applications from ${format(period.first, "MMM d, yyyy")} to ${format(period.last, "MMM d, yyyy")}`
				}
			/>
			<div className="space-y-6">
				<dl
					className={`${panel} ${panelPadding} grid grid-cols-2 gap-x-6 gap-y-7 lg:grid-cols-4`}
				>
					{totals.map(({ label, value, detail }) => (
						<div key={label}>
							<dt className="text-sm font-semibold text-textMain">{label}</dt>
							<dd className="mt-1">
								<span className="block text-[34px] font-extrabold leading-tight tabular-nums text-textMain">
									{value}
								</span>
								<span className="block text-sm text-textSoft">{detail}</span>
							</dd>
						</div>
					))}
				</dl>

				{months.length > 0 && (
					<section className={`${panel} ${panelPadding}`}>
						<h2 className={panelTitle}>Applications sent each month</h2>
						<p className="mt-1 text-sm text-textSoft">
							The last {plural(months.length, "month")}
						</p>
						<MonthColumns months={months} />
					</section>
				)}

				<div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
					<section className={`${panel} ${panelPadding}`}>
						<h2 className={panelTitle}>How far they got</h2>
						<Bars items={countByStage(applications)} total={total} />
					</section>
					<section className={`${panel} ${panelPadding}`}>
						<h2 className={panelTitle}>Where they stand now</h2>
						<Bars
							items={countByStatus(applications).map((item) => ({
								...item,
								color: STATUS_COLORS[item.status],
							}))}
							total={total}
						/>
					</section>
				</div>

				<SourceRates applications={applications} />
			</div>
		</>
	);
}

function SourceRates({ applications }: { applications: ApplicationRecord[] }) {
	const rate = (part: number, total: number) => (
		<td className="py-3 pl-4 text-right tabular-nums">
			<span className="font-bold text-textMain">{percent(part, total)}%</span>
			<span className="block text-textSoft">{part}</span>
		</td>
	);

	return (
		<section className={`${panel} ${panelPadding}`}>
			<h2 className={panelTitle}>Where replies come from</h2>
			<p className="mt-1 text-sm text-textSoft">
				By where you found the job. With only a few applications, a rate can
				change a lot from one reply to the next.
			</p>
			<table className="mt-4 w-full text-left text-sm">
				<thead>
					<tr className="border-b border-border text-textSoft [&>th]:pb-2 [&>th]:font-semibold">
						<th scope="col">Found on</th>
						<th scope="col" className="pl-4 text-right">
							Sent
						</th>
						<th scope="col" className="pl-4 text-right">
							Replies
						</th>
						<th scope="col" className="pl-4 text-right">
							Interviews
						</th>
					</tr>
				</thead>
				<tbody className="divide-y divide-border">
					{ratesBySource(applications).map((row) => (
						<tr key={row.source} className="align-top">
							<th
								scope="row"
								className="break-words py-3 font-semibold text-textMain [overflow-wrap:anywhere]"
							>
								{row.source}
							</th>
							<td className="py-3 pl-4 text-right tabular-nums text-textMain">
								{row.total}
							</td>
							{rate(row.replies, row.total)}
							{rate(row.interviews, row.total)}
						</tr>
					))}
				</tbody>
			</table>
		</section>
	);
}
