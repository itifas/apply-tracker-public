"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { BackToList } from "@/components/applications/back-to-list";
import { DeleteApplication } from "@/components/applications/delete-application";
import { EditApplication } from "@/components/applications/edit-application";
import { StatusBadge } from "@/components/applications/status-badge";
import { StepSelect, useSaveStep } from "@/components/applications/step-selects";
import { RouteTrack } from "@/components/dashboard/route-map";
import { Timeline } from "@/components/applications/timeline";
import { FollowUpDialog } from "@/components/follow-ups/follow-up-dialog";
import { AppShell } from "@/components/layout/app-shell";
import { ErrorNotice, LoadingNotice } from "@/components/ui/notices";
import { PageHeader } from "@/components/ui/page-header";
import {
	panel,
	panelPadding,
	panelTitle,
	secondaryButton,
	textLink,
} from "@/components/ui/styles";
import { REMINDER_LABELS, STEPS } from "@/lib/labels";
import { recallListQuery } from "@/lib/list-filters";
import { toContactLink, toWebUrl } from "@/lib/links";
import { buildTimeline } from "@/lib/timeline";
import { formatDate } from "@/lib/utils/date";
import type { ApplicationDetails, ReminderRecord } from "@/types/application";

function Panel({ title, children }: { title: string; children: ReactNode }) {
	return (
		<section className={`${panel} ${panelPadding}`}>
			<h2 className={panelTitle}>{title}</h2>
			{children}
		</section>
	);
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div className="min-w-0">
			<dt className="text-sm text-textSoft">{label}</dt>
			<dd className="mt-0.5 break-words font-semibold text-textMain">
				{children}
			</dd>
		</div>
	);
}

function LongText({ text }: { text: string }) {
	return (
		<p className="mt-3 whitespace-pre-wrap break-words leading-relaxed text-textMain">
			{text}
		</p>
	);
}

export function ApplicationDetail({ id }: { id: string | null }) {
	const router = useRouter();
	const [application, setApplication] = useState<ApplicationDetails | null>(
		null,
	);
	const [reminders, setReminders] = useState<ReminderRecord[]>([]);
	const [state, setState] = useState<
		"loading" | "ready" | "not-found" | "error"
	>("loading");
	const [editing, setEditing] = useState(false);
	const [deleting, setDeleting] = useState(false);
	const [addingFollowUp, setAddingFollowUp] = useState(false);

	const load = useCallback(async () => {
		if (!id) {
			setState("not-found");
			return;
		}
		try {
			const [response, reminderResponse] = await Promise.all([
				fetch(`/api/applications/${id}`),
				fetch("/api/reminders"),
			]);
			if (response.status === 404) {
				setState("not-found");
				return;
			}
			if (!response.ok || !reminderResponse.ok) {
				throw new Error();
			}
			const all = (await reminderResponse.json()) as ReminderRecord[];
			setApplication(await response.json());
			setReminders(all.filter((item) => item.applicationId === id));
			setState("ready");
		} catch {
			setState("error");
		}
	}, [id]);

	useEffect(() => {
		void load();
	}, [load]);

	const saveStep = useSaveStep(load);

	if (state === "not-found") {
		return (
			<AppShell>
				<div className="mx-auto max-w-6xl">
					<BackToList />
					<PageHeader
						title="Application not found"
						description="It may have been deleted."
					/>
				</div>
			</AppShell>
		);
	}

	if (state === "error") {
		return (
			<AppShell>
				<div className="mx-auto max-w-6xl">
					<BackToList />
					<ErrorNotice
						title="We couldn't load this application."
						onRetry={load}
					/>
				</div>
			</AppShell>
		);
	}

	if (!application) {
		return (
			<AppShell>
				<div className="mx-auto max-w-6xl">
					<LoadingNotice>Loading the application…</LoadingNotice>
				</div>
			</AppShell>
		);
	}

	const postingUrl = toWebUrl(application.applicationLink);
	const contactLink = toContactLink(application.contactInfo);

	return (
		<AppShell>
			<div className="mx-auto max-w-6xl">
				<BackToList />
				<PageHeader
					title={application.company}
					description={application.roleTitle}
				>
					{postingUrl && (
						<a
							href={postingUrl}
							target="_blank"
							rel="noopener noreferrer"
							className={secondaryButton}
						>
							<ExternalLink size={16} aria-hidden="true" />
							View job
						</a>
					)}
					<button
						type="button"
						onClick={() => setEditing(true)}
						className={secondaryButton}
					>
						<Pencil size={16} aria-hidden="true" />
						Edit
					</button>
					<button
						type="button"
						onClick={() => setDeleting(true)}
						className={`${secondaryButton} !text-danger`}
					>
						<Trash2 size={16} aria-hidden="true" />
						Delete
					</button>
				</PageHeader>

				<div className="space-y-6">
					<Panel title="Progress">
						<div className="mt-4 flex items-center gap-3">
							<StatusBadge status={application.finalStatus} size="md" />
							<p className="text-sm text-textSoft">
								Changes as you update the steps.
							</p>
						</div>
						<div className="mt-6">
							<RouteTrack application={application} />
						</div>
						<div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
							{STEPS.map((step) => (
								<div key={step.key}>
									<span
										aria-hidden="true"
										className="mb-1.5 block text-sm font-semibold text-textMain"
									>
										{step.label}
									</span>
									<StepSelect
										application={application}
										step={step}
										onChange={saveStep}
									/>
								</div>
							))}
						</div>
					</Panel>

					<div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
						<Panel title="Details">
							<dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5">
								<Fact label="Applied">
									{formatDate(application.dateApplied)}
								</Fact>
								<Fact label="Days since">{application.daysSinceApply}</Fact>
								{application.location && (
									<Fact label="Location">{application.location}</Fact>
								)}
								{application.salary && (
									<Fact label="Salary">{application.salary}</Fact>
								)}
								{application.source && (
									<Fact label="Found on">{application.source}</Fact>
								)}
								{application.contactPerson && (
									<Fact label="Contact">{application.contactPerson}</Fact>
								)}
								{application.contactInfo && (
									<Fact label="Contact details">
										{contactLink ? (
											<a
												href={contactLink.href}
												{...(contactLink.kind === "web"
													? { target: "_blank", rel: "noopener noreferrer" }
													: {})}
												className="inline-block min-h-[24px] text-primary underline-offset-4 hover:underline"
											>
												{application.contactInfo}
											</a>
										) : (
											application.contactInfo
										)}
									</Fact>
								)}
							</dl>
						</Panel>

						<Panel title="Follow-ups">
							{reminders.length > 0 ? (
								<ul className="mt-4 divide-y divide-border border-y border-border">
									{reminders.map((reminder) => (
										<li
											key={reminder.id}
											className="flex items-baseline justify-between gap-4 py-3 text-sm"
										>
											<span className="text-textMain">
												{REMINDER_LABELS[reminder.reminderType]}
											</span>
											<span className="text-right tabular-nums text-textSoft">
												{formatDate(reminder.reminderDate)}
												{reminder.completed && ", done"}
											</span>
										</li>
									))}
								</ul>
							) : (
								<p className="mt-2 text-textSoft">
									{application.nextFollowUp
										? `Planned for ${formatDate(application.nextFollowUp)}.`
										: "None yet."}
								</p>
							)}
							<div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
								<button
									type="button"
									onClick={() => setAddingFollowUp(true)}
									className={secondaryButton}
								>
									<Plus size={16} aria-hidden="true" />
									Add follow-up
								</button>
								<Link
									href="/reminders"
									className={`${textLink} inline-flex min-h-[32px] items-center`}
								>
									See all follow-ups
								</Link>
							</div>
						</Panel>
					</div>

					<div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
						<div className="min-w-0 space-y-6">
							<Panel title="Notes">
								<LongText text={application.notes ?? "No notes yet."} />
							</Panel>
							{application.interviewNotes && (
								<Panel title="Interview notes">
									<LongText text={application.interviewNotes} />
								</Panel>
							)}
							{application.jobDescription && (
								<Panel title="Job description">
									{/* Often long: scrolls in place, also with the keyboard. */}
									<div
										role="region"
										aria-label="Job description text"
										tabIndex={0}
										className="max-h-96 overflow-y-auto rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-primary"
									>
										<LongText text={application.jobDescription} />
									</div>
								</Panel>
							)}
						</div>
						<Panel title="Timeline">
							<Timeline entries={buildTimeline(application, reminders)} />
						</Panel>
					</div>
				</div>
			</div>

			{editing && (
				<EditApplication
					application={application}
					onClose={() => setEditing(false)}
					onSaved={load}
				/>
			)}
			{addingFollowUp && (
				<FollowUpDialog
					applications={[application]}
					onClose={() => setAddingFollowUp(false)}
					onSaved={load}
				/>
			)}
			{deleting && (
				<DeleteApplication
					application={application}
					onClose={() => setDeleting(false)}
					onDeleted={() => router.push(`/applications${recallListQuery()}`)}
				/>
			)}
		</AppShell>
	);
}
