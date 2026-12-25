"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Pencil, Plus, Undo2 } from "lucide-react";
import { CalendarPanel } from "@/components/follow-ups/calendar-panel";
import { FollowUpDialog } from "@/components/follow-ups/follow-up-dialog";
import { FollowUpRow } from "@/components/follow-ups/follow-up-row";
import { useToast } from "@/components/feedback/toast";
import { AppShell } from "@/components/layout/app-shell";
import { ErrorNotice, LoadingNotice } from "@/components/ui/notices";
import { PageHeader } from "@/components/ui/page-header";
import {
	iconButton,
	panel,
	panelPadding,
	panelTitle,
	primaryButton,
	secondaryButton,
} from "@/components/ui/styles";
import { groupFollowUps, type FollowUpGroup } from "@/lib/follow-ups";
import { plural } from "@/lib/labels";
import { errorText, send } from "@/lib/send";
import type { ApplicationRecord, FollowUp } from "@/types/application";

const GROUPS: Array<{ key: FollowUpGroup; title: string }> = [
	{ key: "overdue", title: "Overdue" },
	{ key: "today", title: "Today" },
	{ key: "tomorrow", title: "Tomorrow" },
	{ key: "later", title: "Later" },
];

export default function FollowUpsPage() {
	const toast = useToast();
	const [followUps, setFollowUps] = useState<FollowUp[]>([]);
	const [applications, setApplications] = useState<ApplicationRecord[]>([]);
	const [state, setState] = useState<"loading" | "ready" | "error">("loading");
	const [adding, setAdding] = useState(false);
	const [editing, setEditing] = useState<FollowUp | null>(null);
	const [planning, setPlanning] = useState(false);

	const load = useCallback(async () => {
		try {
			const [followUpsResponse, applicationsResponse] = await Promise.all([
				fetch("/api/reminders"),
				fetch("/api/applications"),
			]);
			if (!followUpsResponse.ok || !applicationsResponse.ok) {
				throw new Error();
			}
			setFollowUps(await followUpsResponse.json());
			setApplications(await applicationsResponse.json());
			setState("ready");
		} catch {
			setState("error");
		}
	}, []);

	useEffect(() => {
		void load();
	}, [load]);

	async function setDone(followUp: FollowUp, completed: boolean) {
		try {
			await send("PATCH", `/api/reminders/${followUp.id}/complete`, {
				completed,
			});
		} catch (reason) {
			toast.error("Not saved", { description: errorText(reason) });
		}
		await load();
	}

	async function addUsual() {
		setPlanning(true);
		try {
			const { created } = await send<{ created: number }>(
				"PUT",
				"/api/reminders",
			);
			if (created > 0) {
				toast.success(`${plural(created, "follow-up")} added`);
			} else {
				toast.info("Nothing to add", {
					description: "Every application that's waiting already has them.",
				});
			}
			await load();
		} catch (reason) {
			toast.error("Nothing was added", { description: errorText(reason) });
		} finally {
			setPlanning(false);
		}
	}

	const today = new Date();
	const groups = groupFollowUps(followUps, today);
	const open = followUps.length - groups.done.length;
	const due = groups.overdue.length + groups.today.length;

	return (
		<AppShell>
			<div className="mx-auto max-w-6xl">
				{state === "loading" && (
					<LoadingNotice>Loading your follow-ups…</LoadingNotice>
				)}
				{state === "error" && (
					<ErrorNotice
						title="We couldn't load your follow-ups."
						onRetry={load}
					/>
				)}
				{state === "ready" && (
					<>
						<PageHeader
							title="Follow-ups"
							description={
								<span role="status">
									{open === 0 ? "None planned" : `${open} planned, ${due} due`}
								</span>
							}
						>
							{applications.length > 0 && (
								<button
									type="button"
									onClick={() => setAdding(true)}
									className={primaryButton}
								>
									<Plus size={16} aria-hidden="true" />
									Add follow-up
								</button>
							)}
						</PageHeader>

						<div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.7fr_1fr]">
							<div className={`${panel} ${panelPadding} min-w-0`}>
								{open === 0 && (
									<>
										<h2 className={panelTitle}>Nothing to chase</h2>
										<p className="mt-1 text-textSoft">
											{applications.length > 0
												? "Add a follow-up for an application you're waiting on."
												: "Add an application first, then plan when to follow up."}
										</p>
									</>
								)}
								<div className="space-y-8">
									{GROUPS.filter(({ key }) => groups[key].length > 0).map(
										({ key, title }) => (
											<section key={key} aria-labelledby={`group-${key}`}>
												<h2 id={`group-${key}`} className={panelTitle}>
													{title}
												</h2>
												<ul className="mt-2 divide-y divide-border">
													{groups[key].map((item) => (
														<FollowUpRow
															key={item.id}
															followUp={item}
															today={today}
														>
															<button
																type="button"
																onClick={() => setEditing(item)}
																title="Edit"
																aria-label={`Edit follow-up for ${item.company}`}
																className={iconButton}
															>
																<Pencil size={16} />
															</button>
															<button
																type="button"
																onClick={() => setDone(item, true)}
																aria-label={`Mark follow-up for ${item.company} as done`}
																className={secondaryButton}
															>
																<Check size={16} aria-hidden="true" />
																Done
															</button>
														</FollowUpRow>
													))}
												</ul>
											</section>
										),
									)}
								</div>
								{groups.done.length > 0 && (
									<details className="mt-8 border-t border-border pt-4">
										<summary className="cursor-pointer rounded-sm py-1 text-sm font-semibold text-textMain outline-none focus-visible:ring-2 focus-visible:ring-primary">
											Done ({groups.done.length})
										</summary>
										<ul className="mt-2 divide-y divide-border">
											{groups.done.map((item) => (
												<FollowUpRow
													key={item.id}
													followUp={item}
													today={today}
												>
													<button
														type="button"
														onClick={() => setDone(item, false)}
														title="Not done yet"
														aria-label={`Mark follow-up for ${item.company} as not done`}
														className={iconButton}
													>
														<Undo2 size={16} />
													</button>
												</FollowUpRow>
											))}
										</ul>
									</details>
								)}
							</div>

							<div className="space-y-6">
								<section className={`${panel} ${panelPadding}`}>
									<h2 className={panelTitle}>Plan the usual ones</h2>
									<p className="mt-2 text-sm text-textSoft">
										Adds follow-ups 3, 7, 14 and 30 days after you applied, for
										every application that&apos;s waiting for an answer. Past
										dates and ones you already have are skipped.
									</p>
									<button
										type="button"
										onClick={addUsual}
										disabled={planning || applications.length === 0}
										className={`${secondaryButton} mt-4`}
									>
										<Plus size={16} aria-hidden="true" />
										Add the usual follow-ups
									</button>
								</section>
								<CalendarPanel />
							</div>
						</div>
					</>
				)}
			</div>

			{adding && (
				<FollowUpDialog
					applications={applications}
					onClose={() => setAdding(false)}
					onSaved={load}
				/>
			)}
			{editing && (
				<FollowUpDialog
					followUp={editing}
					onClose={() => setEditing(null)}
					onSaved={load}
				/>
			)}
		</AppShell>
	);
}
