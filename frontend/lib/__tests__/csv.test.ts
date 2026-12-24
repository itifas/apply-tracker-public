import { describe, expect, it } from "vitest";
import {
	escapeCSVField,
	parseRFC4180CSV,
	protectFormula,
	toCSV,
	unprotectFormula,
	UTF8_BOM,
} from "@/lib/csv";

// Obviously fake data only.
const HEADERS = [
	"company",
	"roleTitle",
	"location",
	"applicationLink",
	"dateApplied",
	"contactPerson",
	"contactInfo",
	"salary",
	"notes",
];

const FIXTURE: string[][] = [
	[
		"Example Corp",
		"Junior Developer",
		"Athens, Greece",
		"https://jobs.example.com/123",
		"2026-01-15T00:00:00.000Z",
		"Jane Doe",
		"jane.doe@example.com",
		"20,000 - 25,000 EUR",
		'Said "we will call you".\r\nSecond line\nThird line',
	],
	[
		"Παράδειγμα Α.Ε.",
		"Μηχανικός Λογισμικού",
		"Θεσσαλονίκη",
		"",
		"2026-02-01",
		"Γιάννης Παπαδόπουλος",
		"recruiter@example.com",
		"",
		"Σημειώσεις με ελληνικά, κόμματα και \"εισαγωγικά\"",
	],
	[
		"=HYPERLINK(\"https://evil.example.com\",\"click\")",
		"+Intern",
		"-Remote",
		"",
		"2026-03-10",
		"@handle",
		"\tTabbed",
		"'=already quoted",
		"\rstarts with CR",
	],
	["  padded  ", "Role", "", "", "2026-04-01", "", "", "", "trailing space "],
];

function roundTrip(headers: string[], rows: string[][]) {
	const result = parseRFC4180CSV(UTF8_BOM + toCSV(headers, rows));
	return {
		rows: result.rows.map((row) => headers.map((header) => row[header])),
		errors: result.errors,
	};
}

describe("escapeCSVField", () => {
	it("leaves plain values alone", () => {
		expect(escapeCSVField("Example Corp")).toBe("Example Corp");
	});

	it("quotes commas, quotes and newlines", () => {
		expect(escapeCSVField("a,b")).toBe('"a,b"');
		expect(escapeCSVField('say "hi"')).toBe('"say ""hi"""');
		expect(escapeCSVField("line1\nline2")).toBe('"line1\nline2"');
	});

	it("prefixes formula triggers with an apostrophe", () => {
		for (const value of ["=1+1", "+1", "-1", "@SUM(A1)", "\tx"]) {
			expect(escapeCSVField(value).replace(/^"/, "").startsWith("'")).toBe(true);
		}
		expect(escapeCSVField("\rx")).toBe("\"'\rx\"");
	});
});

describe("protectFormula / unprotectFormula", () => {
	it("round-trips values with and without existing apostrophes", () => {
		for (const value of ["=x", "'=x", "''=x", "'plain", "plain", "-5", "", "'"]) {
			expect(unprotectFormula(protectFormula(value))).toBe(value);
		}
	});

	it("only strips an apostrophe that is followed by a trigger", () => {
		expect(unprotectFormula("'plain")).toBe("'plain");
		expect(unprotectFormula("'=x")).toBe("=x");
	});
});

describe("toCSV", () => {
	it("uses CRLF line endings", () => {
		expect(toCSV(["a", "b"], [["1", "2"]])).toBe("a,b\r\n1,2\r\n");
	});
});

describe("parseRFC4180CSV", () => {
	it("parses quoted commas and escaped quotes", () => {
		const result = parseRFC4180CSV('a,b\n"x, y","say ""hi"""\n');
		expect(result.errors).toEqual([]);
		expect(result.rows).toEqual([{ a: "x, y", b: 'say "hi"' }]);
	});

	it("keeps embedded newlines in quoted fields and reports start lines", () => {
		const result = parseRFC4180CSV('a,b\n1,"line1\nline2\r\nline3"\n2,ok\n');
		expect(result.errors).toEqual([]);
		expect(result.rows).toEqual([
			{ a: "1", b: "line1\nline2\r\nline3" },
			{ a: "2", b: "ok" },
		]);
		expect(result.lineNumbers).toEqual([2, 5]);
	});

	it("accepts CRLF and LF", () => {
		expect(parseRFC4180CSV("a,b\r\n1,2\r\n3,4").rows).toEqual([
			{ a: "1", b: "2" },
			{ a: "3", b: "4" },
		]);
	});

	it("strips a leading UTF-8 BOM", () => {
		const result = parseRFC4180CSV("﻿company,roleTitle\r\nExample,Dev\r\n");
		expect(Object.keys(result.rows[0])).toEqual(["company", "roleTitle"]);
	});

	it("handles Greek text", () => {
		const result = parseRFC4180CSV("εταιρεία,ρόλος\r\nΠαράδειγμα,\"Μηχανικός, junior\"\r\n");
		expect(result.rows).toEqual([{ "εταιρεία": "Παράδειγμα", "ρόλος": "Μηχανικός, junior" }]);
	});

	it("trims unquoted fields but not quoted ones", () => {
		expect(parseRFC4180CSV('a,b\n  x  ,"  y  "\n').rows).toEqual([{ a: "x", b: "  y  " }]);
	});

	it("skips blank lines", () => {
		expect(parseRFC4180CSV("a,b\n\n1,2\n\n").rows).toEqual([{ a: "1", b: "2" }]);
	});

	it("reports an unterminated quote with the row start line", () => {
		const result = parseRFC4180CSV('a,b\n1,2\n3,"never closed\nmore\n');
		expect(result.rows).toEqual([{ a: "1", b: "2" }]);
		expect(result.errors).toEqual([
			{ lineNumber: 3, reason: expect.stringMatching(/never closed/i) },
		]);
	});

	it("pads short rows and rejects rows with extra columns", () => {
		const result = parseRFC4180CSV("a,b\n1\n1,2,3\n5,6\n");
		expect(result.rows).toEqual([
			{ a: "1", b: "" },
			{ a: "5", b: "6" },
		]);
		expect(result.lineNumbers).toEqual([2, 4]);
		expect(result.errors).toEqual([
			{ lineNumber: 3, reason: "Expected 2 columns but found 3" },
		]);
	});

	it("reports stray quotes", () => {
		const result = parseRFC4180CSV('a,b\n"x"y,2\nq"r,3\n');
		expect(result.rows).toEqual([]);
		expect(result.errors.map((error) => error.lineNumber)).toEqual([2, 3]);
	});

	it("returns nothing for empty input", () => {
		expect(parseRFC4180CSV("").rows).toEqual([]);
		expect(parseRFC4180CSV("﻿").errors).toEqual([]);
	});
});

describe("round-trip", () => {
	it("parse(toCSV(x)) === x for the fixture", () => {
		const result = roundTrip(HEADERS, FIXTURE);
		expect(result.errors).toEqual([]);
		expect(result.rows).toEqual(FIXTURE);
	});

	it("restores formula-prefixed values exactly", () => {
		const values = ["=1+1", "+1", "-1", "@x", "\tx", "\rx", "'=x", "''+y", "'plain"];
		const result = roundTrip(["v"], values.map((value) => [value]));
		expect(result.rows.map(([value]) => value)).toEqual(values);
	});
});
