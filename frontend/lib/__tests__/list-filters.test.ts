import { describe, expect, it } from "vitest";
import { isFiltered, parseListFilters, toListQuery } from "@/lib/list-filters";

const parse = (query: string) => parseListFilters(new URLSearchParams(query));

describe("list filters in the address", () => {
	it("round-trips every filter", () => {
		const query = "?q=Caf%C3%A9+%26+Co&status=OFFER&sortBy=company&sortDirection=asc";
		expect(toListQuery(parse(query))).toBe(query);
		expect(parse(query)).toEqual({ q: "Café & Co", status: "OFFER", sortBy: "company", sortDirection: "asc" });
	});

	it("keeps the address clean when nothing is filtered", () => {
		expect(toListQuery(parse(""))).toBe("");
		expect(isFiltered(parse("sortBy=company"))).toBe(false);
		expect(isFiltered(parse("status=Rejected"))).toBe(true);
	});

	it("ignores values it doesn't know", () => {
		expect(toListQuery(parse("status=Nope&sortBy=passwordHash&sortDirection=up"))).toBe("");
	});
});
