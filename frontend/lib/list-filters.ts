import { FinalStatus } from "@prisma/client";

// Search, status and sorting of the Applications list. They live in the page
// address, so going back, reloading and sharing a link keep them.

const SORT_FIELDS = ["dateApplied", "company", "roleTitle", "createdAt"] as const;

export type ListFilters = {
	q: string;
	status: "all" | FinalStatus;
	sortBy: (typeof SORT_FIELDS)[number];
	sortDirection: "asc" | "desc";
};

const DEFAULT_FILTERS: ListFilters = {
	q: "",
	status: "all",
	sortBy: "dateApplied",
	sortDirection: "desc",
};

function oneOf<T extends string>(value: string | null, allowed: readonly T[]) {
	return allowed.find((item) => item === value);
}

/** Reads filters from an address. Unknown values fall back to the default. */
export function parseListFilters(params: {
	get(name: string): string | null;
}): ListFilters {
	return {
		q: params.get("q") ?? DEFAULT_FILTERS.q,
		status:
			oneOf(params.get("status"), Object.values(FinalStatus)) ??
			DEFAULT_FILTERS.status,
		sortBy: oneOf(params.get("sortBy"), SORT_FIELDS) ?? DEFAULT_FILTERS.sortBy,
		sortDirection:
			oneOf(params.get("sortDirection"), ["asc", "desc"] as const) ??
			DEFAULT_FILTERS.sortDirection,
	};
}

/** "?status=Rejected", or "" when everything is at its default. */
export function toListQuery(filters: ListFilters): string {
	const params = new URLSearchParams();
	for (const key of ["q", "status", "sortBy", "sortDirection"] as const) {
		if (filters[key] !== DEFAULT_FILTERS[key]) {
			params.set(key, filters[key]);
		}
	}
	const query = params.toString();
	return query ? `?${query}` : "";
}

export function isFiltered(filters: ListFilters): boolean {
	return filters.q.trim() !== "" || filters.status !== "all";
}

const STORAGE_KEY = "apply-tracker.list-query";

/** Remembers the list as it was, for the "Back to applications" links. */
export function rememberListQuery(query: string) {
	try {
		window.sessionStorage.setItem(STORAGE_KEY, query);
	} catch {
		// Storage unavailable: the link opens the full list.
	}
}

export function recallListQuery(): string {
	try {
		const stored = window.sessionStorage.getItem(STORAGE_KEY) ?? "";
		return toListQuery(parseListFilters(new URLSearchParams(stored)));
	} catch {
		return "";
	}
}
