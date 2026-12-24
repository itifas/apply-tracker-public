import { describe, expect, it } from "vitest";
import { linkToStore, toContactLink, toLocalPath, toWebUrl } from "@/lib/links";

describe("toWebUrl", () => {
	it("keeps http and https addresses", () => {
		expect(toWebUrl("https://jobs.example.com/1?a=b#c")).toBe("https://jobs.example.com/1?a=b#c");
		expect(toWebUrl("http://localhost:3000/x")).toBe("http://localhost:3000/x");
	});

	it("completes an address without https://", () => {
		expect(toWebUrl("jobs.example.com/1")).toBe("https://jobs.example.com/1");
		expect(toWebUrl(" www.example.com ")).toBe("https://www.example.com/");
		expect(toWebUrl("example.com:8080/a")).toBe("https://example.com:8080/a");
	});

	it("refuses everything that isn't a web address", () => {
		for (const value of [
			"javascript:alert(1)",
			"JavaScript:alert(1)",
			"java\nscript:alert(1)",
			"\u0001javascript:alert(1)",
			"data:text/html,<script>alert(1)</script>",
			"vbscript:x",
			"file:///etc/passwd",
			"https://bank.example@evil.example/",
			"https://",
			"see the email",
			"LinkedIn",
			"",
			null,
			undefined,
		]) {
			expect(toWebUrl(value), String(value)).toBeNull();
		}
	});
});

describe("linkToStore", () => {
	it("keeps complete links as typed, completes short ones, empties to null", () => {
		expect(linkToStore("https://Example.com")).toBe("https://Example.com");
		expect(linkToStore("example.com/job")).toBe("https://example.com/job");
		expect(linkToStore("  ")).toBeNull();
		expect(linkToStore(undefined)).toBeNull();
	});

	it("returns undefined for a link that can't be used", () => {
		expect(linkToStore("javascript:alert(1)")).toBeUndefined();
	});
});

describe("toContactLink", () => {
	it("links emails, also with a name around them", () => {
		expect(toContactLink("jane.doe@example.com")).toEqual({ kind: "email", href: "mailto:jane.doe@example.com" });
		expect(toContactLink("Jane Doe <jane@example.com>")?.href).toBe("mailto:jane@example.com");
	});

	it("can't add extra mail fields", () => {
		expect(toContactLink("a@example.com?bcc=b@example.org")?.href ?? "").not.toContain("bcc");
	});

	it("links phone numbers", () => {
		expect(toContactLink("+357 22 000-000")).toEqual({ kind: "phone", href: "tel:+35722000000" });
	});

	it("links web profiles and leaves other text alone", () => {
		expect(toContactLink("linkedin.com/in/example")?.href).toBe("https://linkedin.com/in/example");
		expect(toContactLink("@jane on Slack")).toBeNull();
		expect(toContactLink("javascript:alert(1)")).toBeNull();
		expect(toContactLink("ext. 12")).toBeNull();
	});
});

describe("toLocalPath", () => {
	const origin = "http://localhost:3001";

	it("returns to a page of this site", () => {
		expect(toLocalPath("/applications?q=a", origin)).toBe("/applications?q=a");
	});

	it("never leaves this site", () => {
		for (const next of ["//evil.example", "/\\evil.example", "/\t/evil.example", "https://evil.example", "javascript:alert(1)", "", null]) {
			expect(toLocalPath(next, origin), String(next)).toBe("/dashboard");
		}
	});
});
