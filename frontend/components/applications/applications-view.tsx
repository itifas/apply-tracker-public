"use client";

import { FinalStatus } from "@prisma/client";
import { Download, Plus, Search, Upload } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ApplicationList } from "@/components/applications/application-list";
import { DeleteApplication } from "@/components/applications/delete-application";
import { EditApplication } from "@/components/applications/edit-application";
import { ImportCsv } from "@/components/applications/import-csv";
import { useToast } from "@/components/feedback/toast";
import { AppShell } from "@/components/layout/app-shell";
import { ErrorNotice, LoadingNotice } from "@/components/ui/notices";
import { PageHeader } from "@/components/ui/page-header";
import {
	field,
	panel,
	panelTitle,
	primaryButton,
	secondaryButton,
} from "@/components/ui/styles";
import { downloadFile } from "@/lib/download";
import { STATUS_LABELS } from "@/lib/labels";
import {
	isFiltered,
	parseListFilters,
	rememberListQuery,
	toListQuery,
	type ListFilters,
} from "@/lib/list-filters";
import { errorText } from "@/lib/send";
import type { ApplicationRecord } from "@/types/application";

const isText = (sortBy: ListFilters["sortBy"]) =>
	sortBy === "company" || sortBy === "roleTitle";

function countText(count: number, filtered: boolean) {
	const noun = count === 1 ? "application" : "applications";
	return filtered ? `${count} matching ${noun}` : `${count} ${noun}`;
}

export function ApplicationsView() {
	const toast = useToast();
	const [applications, setApplications] = useState<ApplicationRecord[]>([]);
	const searchParams = useSearchParams();
	const filters = useMemo(() => parseListFilters(searchParams), [searchParams]);
	const { status, sortBy, sortDirection } = filters;
	// The search box runs ahead of the address while someone is typing.
	const [query, setQuery] = useState(filters.q);
	const appliedQuery = useRef(filters.q);

	const updateFilters = useCallback(
		(changes: Partial<ListFilters>) => {
			const next = toListQuery({ ...filters, ...changes });
			window.history.replaceState(null, "", `${window.location.pathname}${next}`);
		},
		[filters],
	);

	useEffect(() => {
		if (query === appliedQuery.current) {
			return;
		}
		const timer = window.setTimeout(() => {
			appliedQuery.current = query;
			updateFilters({ q: query });
		}, 200);
		return () => window.clearTimeout(timer);
	}, [query, updateFilters]);

	// Pick up searches made from the top bar, and going back.
	useEffect(() => {
		if (filters.q !== appliedQuery.current) {
			appliedQuery.current = filters.q;
			setQuery(filters.q);
		}
	}, [filters.q]);

	useEffect(() => {
		rememberListQuery(toListQuery(filters));
	}, [filters]);

	const [importing, setImporting] = useState(false);
	const [isLoading, setIsLoading] = useState(true);
	const [failed, setFailed] = useState(false);
	const [editing, setEditing] = useState<ApplicationRecord | null>(null);
	const [deleting, setDeleting] = useState<ApplicationRecord | null>(null);

	const latestLoad = useRef(0);
	const loadApplications = useCallback(async () => {
		// Only the newest request may fill the list; slower old ones are ignored.
		const load = ++latestLoad.current;
		setFailed(false);

		try {
			const params = new URLSearchParams(filters);
			const response = await fetch(`/api/applications?${params.toString()}`);

			if (!response.ok) {
				throw new Error("Unable to load applications.");
			}

			const data = await response.json();
			if (load === latestLoad.current) {
				setApplications(Array.isArray(data) ? data : []);
				setIsLoading(false);
			}
		} catch {
			if (load === latestLoad.current) {
				setApplications([]);
				setFailed(true);
				setIsLoading(false);
			}
		}
	}, [filters]);

	useEffect(() => {
		void loadApplications();
	}, [loadApplications]);

	async function exportCSV() {
		try {
			await downloadFile("/api/export/csv", "applications-export.csv");
		} catch (reason) {
			toast.error("Export failed", { description: errorText(reason) });
		}
	}

	function clearFilters() {
		appliedQuery.current = "";
		setQuery("");
		updateFilters({ q: "", status: "all" });
	}

	const filtered = isFiltered(filters);
	const ready = !isLoading && !failed;

	return (
		<AppShell>
			<div className="mx-auto max-w-6xl">
				<PageHeader
					title="Applications"
					description={
						<span role="status">
							{ready ? countText(applications.length, filtered) : "\u00a0"}
						</span>
					}
				>
					<button
						type="button"
						onClick={() => setImporting(!importing)}
						aria-expanded={importing}
						className={secondaryButton}
					>
						<Upload size={16} aria-hidden="true" />
						Import
					</button>
					<button type="button" onClick={exportCSV} className={secondaryButton}>
						<Download size={16} aria-hidden="true" />
						Export
					</button>
					<Link href="/applications/new" className={primaryButton}>
						<Plus size={16} aria-hidden="true" />
						Add application
					</Link>
				</PageHeader>

				{importing && (
					<ImportCsv
						onClose={() => setImporting(false)}
						onImported={loadApplications}
					/>
				)}

				<div className="mb-4 grid grid-cols-2 gap-2 md:grid-cols-[1fr_170px_170px_150px]">
					<div className="relative col-span-2 md:col-span-1">
						<Search
							size={16}
							aria-hidden="true"
							className="absolute left-3 top-1/2 -translate-y-1/2 text-textSoft"
						/>
						<input
							type="search"
							aria-label="Search by company, role or location"
							placeholder="Company, role or location"
							value={query}
							onChange={(event) => setQuery(event.target.value)}
							className={`${field} !pl-9`}
						/>
					</div>
					<select
						aria-label="Filter by status"
						value={status}
						onChange={(event) =>
							updateFilters({
								status: event.target.value as ListFilters["status"],
							})
						}
						className={`${field} col-span-2 md:col-span-1`}
					>
						<option value="all">All statuses</option>
						{Object.values(FinalStatus).map((value) => (
							<option key={value} value={value}>
								{STATUS_LABELS[value]}
							</option>
						))}
					</select>
					<select
						aria-label="Sort by"
						value={sortBy}
						onChange={(event) => {
							const next = event.target.value as ListFilters["sortBy"];
							updateFilters({
								sortBy: next,
								// Names start at A, dates at the newest.
								...(isText(next) === isText(sortBy)
									? {}
									: { sortDirection: isText(next) ? "asc" : "desc" }),
							});
						}}
						className={field}
					>
						<option value="dateApplied">Date applied</option>
						<option value="createdAt">Date added</option>
						<option value="company">Company</option>
						<option value="roleTitle">Role</option>
					</select>
					<select
						aria-label="Sort order"
						value={sortDirection}
						onChange={(event) =>
							updateFilters({
								sortDirection: event.target.value as "asc" | "desc",
							})
						}
						className={field}
					>
						<option value="desc">
							{isText(sortBy) ? "Z to A" : "Newest first"}
						</option>
						<option value="asc">
							{isText(sortBy) ? "A to Z" : "Oldest first"}
						</option>
					</select>
				</div>

				{isLoading && <LoadingNotice>Loading your applications…</LoadingNotice>}

				{failed && !isLoading && (
					<ErrorNotice
						title="We couldn't load your applications."
						onRetry={loadApplications}
					/>
				)}

				{ready && applications.length > 0 && (
					<ApplicationList
						applications={applications}
						onChanged={loadApplications}
						onEdit={setEditing}
						onDelete={setDeleting}
					/>
				)}

				{ready && applications.length === 0 && (
					<div className={`${panel} px-5 py-12 sm:px-8`}>
						<h2 className={panelTitle}>
							{filtered ? "Nothing matches" : "No applications yet"}
						</h2>
						<p className="mt-1 text-textSoft">
							{filtered
								? "Try another search or status."
								: "Add the first job you applied to, or import a CSV file."}
						</p>
						{filtered && (
							<button
								type="button"
								onClick={clearFilters}
								className={`${secondaryButton} mt-5`}
							>
								Clear search and filters
							</button>
						)}
					</div>
				)}
			</div>

			{editing && (
				<EditApplication
					application={editing}
					onClose={() => setEditing(null)}
					onSaved={loadApplications}
				/>
			)}
			{deleting && (
				<DeleteApplication
					application={deleting}
					onClose={() => setDeleting(null)}
					onDeleted={loadApplications}
				/>
			)}
		</AppShell>
	);
}
