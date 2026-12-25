"use client";

import Link from "next/link";
import { ExternalLink, Pencil, Trash2 } from "lucide-react";
import { StatusBadge } from "@/components/applications/status-badge";
import { StepSelect, useSaveStep } from "@/components/applications/step-selects";
import { iconButton, panel } from "@/components/ui/styles";
import { applicationHref } from "@/lib/demo/config";
import { STEPS } from "@/lib/labels";
import { toWebUrl } from "@/lib/links";
import { formatDate } from "@/lib/utils/date";
import type { ApplicationRecord } from "@/types/application";

type ListProps = {
	applications: ApplicationRecord[];
	onChanged: () => void;
	onEdit: (application: ApplicationRecord) => void;
	onDelete: (application: ApplicationRecord) => void;
};

function daysAgo(days: number) {
	if (days <= 0) return "today";
	return days === 1 ? "1 day ago" : `${days} days ago`;
}

function Name({ application }: { application: ApplicationRecord }) {
	return (
		<Link
			href={applicationHref(application.id)}
			className="group block rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-primary"
		>
			<span className="block truncate font-bold text-textMain group-hover:text-primary">
				{application.company}
			</span>
			<span className="block truncate text-sm text-textSoft">
				{application.roleTitle}
			</span>
			{application.location && (
				<span className="block truncate text-sm text-textSoft">
					{application.location}
				</span>
			)}
		</Link>
	);
}

function Actions({
	application,
	onEdit,
	onDelete,
}: Pick<ListProps, "onEdit" | "onDelete"> & {
	application: ApplicationRecord;
}) {
	const url = toWebUrl(application.applicationLink);
	return (
		<div className="flex justify-end">
			{url && (
				<a
					href={url}
					target="_blank"
					rel="noopener noreferrer"
					title="Open the job link"
					aria-label={`Open application link for ${application.company}`}
					className={iconButton}
				>
					<ExternalLink size={16} />
				</a>
			)}
			<button
				type="button"
				onClick={() => onEdit(application)}
				title="Edit"
				aria-label={`Edit ${application.company}`}
				className={iconButton}
			>
				<Pencil size={16} />
			</button>
			<button
				type="button"
				onClick={() => onDelete(application)}
				title="Delete"
				aria-label={`Delete ${application.company}`}
				className={`${iconButton} hover:text-danger`}
			>
				<Trash2 size={16} />
			</button>
		</div>
	);
}

// A table on wide screens and one block per application below that.
export function ApplicationList({
	applications,
	onChanged,
	onEdit,
	onDelete,
}: ListProps) {
	const saveStep = useSaveStep(onChanged);

	return (
		<>
			<ul
				className={`${panel} divide-y divide-border xl:hidden`}
				aria-label="Applications"
			>
				{applications.map((app) => (
					<li key={app.id} className="px-4 py-4 sm:px-6">
						<div className="flex items-start justify-between gap-3">
							<div className="min-w-0 flex-1">
								<Name application={app} />
							</div>
							<StatusBadge status={app.finalStatus} />
						</div>
						<div className="mt-3 grid grid-cols-3 gap-2">
							{STEPS.map((step) => (
								<div key={step.key} className="min-w-0">
									<span
										aria-hidden="true"
										className="mb-1 block text-xs text-textSoft"
									>
										{step.label}
									</span>
									<StepSelect
										application={app}
										step={step}
										onChange={saveStep}
									/>
								</div>
							))}
						</div>
						<div className="-mr-2 mt-1 flex items-center justify-between gap-3">
							<p className="text-sm tabular-nums text-textSoft">
								{`${formatDate(app.dateApplied)}, ${daysAgo(app.daysSinceApply)}`}
							</p>
							<Actions application={app} onEdit={onEdit} onDelete={onDelete} />
						</div>
					</li>
				))}
			</ul>

			<div className={`${panel} hidden xl:block`}>
				<table className="w-full table-fixed text-left text-sm">
					<thead>
						<tr className="border-b border-border text-textSoft [&>th]:px-2 [&>th]:py-3 [&>th]:font-semibold">
							<th className="!pl-6">Application</th>
							<th className="w-[120px]">Applied</th>
							{STEPS.map((step) => (
								<th key={step.key} className="w-[112px]">
									{step.label}
								</th>
							))}
							<th className="w-[116px]">Status</th>
							<th className="w-[144px] !pr-4 text-right">
								<span className="sr-only">Actions</span>
							</th>
						</tr>
					</thead>
					<tbody className="divide-y divide-border">
						{applications.map((app) => (
							<tr key={app.id} className="[&>td]:px-2 [&>td]:py-3">
								<td className="!pl-6">
									<Name application={app} />
								</td>
								<td className="tabular-nums">
									<span className="block text-textMain">
										{formatDate(app.dateApplied)}
									</span>
									<span className="block text-textSoft first-letter:uppercase">
										{daysAgo(app.daysSinceApply)}
									</span>
								</td>
								{STEPS.map((step) => (
									<td key={step.key}>
										<StepSelect
											application={app}
											step={step}
											onChange={saveStep}
										/>
									</td>
								))}
								<td>
									<StatusBadge status={app.finalStatus} />
								</td>
								<td className="!pr-4">
									<Actions
										application={app}
										onEdit={onEdit}
										onDelete={onDelete}
									/>
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</>
	);
}
