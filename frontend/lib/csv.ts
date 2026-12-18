import { StepStatus } from "@prisma/client";

// CSV reading and writing shared by the server API routes and the browser
// demo / desktop app (lib/demo/api.ts), so every version handles files the
// same way. Follows RFC 4180: quoted fields may hold commas, quotes ("") and
// line breaks.

type CSVRow = Record<string, string>;

export type CSVRowError = { lineNumber: number; reason: string };

export interface CSVParseResult {
	rows: CSVRow[];
	errors: CSVRowError[];
	/** 1-based line number where each entry of `rows` starts (same order). */
	lineNumbers: number[];
}

// Characters that make spreadsheet apps (Excel, LibreOffice, Sheets) treat a
// cell as a formula. See OWASP "CSV Injection".
const FORMULA_TRIGGER = /^'*[=+\-@\t\r]/;

// A value that starts with a trigger character (optionally after existing
// apostrophes) gets one extra leading apostrophe on export. The parser
// removes exactly one, so exporting and importing again gives back the
// same text.
export function protectFormula(value: string): string {
	return FORMULA_TRIGGER.test(value) ? `'${value}` : value;
}

export function unprotectFormula(value: string): string {
	return value.startsWith("'") && FORMULA_TRIGGER.test(value.slice(1))
		? value.slice(1)
		: value;
}

// Escape one field. Fields with leading or trailing spaces are quoted too,
// because the parser trims unquoted fields.
export function escapeCSVField(raw: string): string {
	const value = protectFormula(raw);
	if (/[",\r\n]/.test(value) || /^\s|\s$/.test(value)) {
		return `"${value.replace(/"/g, '""')}"`;
	}
	return value;
}

/** UTF-8 byte order mark, so Excel opens the file as UTF-8 (Greek text). */
export const UTF8_BOM = "\uFEFF";

// Build a CSV document with CRLF line endings, as RFC 4180 asks.
export function toCSV(headers: string[], rows: string[][]): string {
	const lines = [headers, ...rows].map((fields) =>
		fields.map(escapeCSVField).join(","),
	);
	return lines.join("\r\n") + "\r\n";
}

type RawRecord = { fields: string[]; lineNumber: number };

// Character-level tokenizer over the whole input. Accepts CRLF and LF.
function tokenizeCSV(input: string): {
	records: RawRecord[];
	errors: CSVRowError[];
} {
	const records: RawRecord[] = [];
	const errors: CSVRowError[] = [];

	let fields: string[] = [];
	let field = "";
	let fieldQuoted = false;
	let inQuotes = false;
	let afterClosingQuote = false;
	let line = 1;
	let recordStartLine = 1;
	let malformed: string | null = null;

	const endField = () => {
		fields.push(fieldQuoted ? field : field.trim());
		field = "";
		fieldQuoted = false;
		afterClosingQuote = false;
	};

	const endRecord = () => {
		const blank = fields.length === 0 && field.trim() === "" && !fieldQuoted;
		endField();
		if (malformed) {
			errors.push({ lineNumber: recordStartLine, reason: malformed });
		} else if (!blank) {
			records.push({ fields, lineNumber: recordStartLine });
		}
		fields = [];
		malformed = null;
		recordStartLine = line;
	};

	for (let i = 0; i < input.length; i++) {
		const char = input[i];

		if (inQuotes) {
			if (char === '"') {
				if (input[i + 1] === '"') {
					field += '"';
					i++;
				} else {
					inQuotes = false;
					afterClosingQuote = true;
				}
			} else {
				if (char === "\n") line++;
				field += char;
			}
			continue;
		}

		if (char === ",") {
			endField();
		} else if (char === "\r" && input[i + 1] === "\n") {
			i++;
			line++;
			endRecord();
		} else if (char === "\n") {
			line++;
			endRecord();
		} else if (
			char === '"' &&
			field.trim() === "" &&
			!afterClosingQuote &&
			!fieldQuoted
		) {
			// Opening quote; spaces before it are ignored.
			field = "";
			fieldQuoted = true;
			inQuotes = true;
		} else if (afterClosingQuote) {
			if (char !== " " && char !== "\t") {
				malformed ??= "Unexpected character after a closing quote";
			}
		} else {
			if (char === '"') {
				malformed ??= "Unexpected quote inside an unquoted field";
			}
			field += char;
		}
	}

	if (inQuotes) {
		errors.push({
			lineNumber: recordStartLine,
			reason: "Quoted field is never closed (missing closing quote)",
		});
	} else if (field !== "" || fieldQuoted || fields.length > 0) {
		endRecord();
	}

	return { records, errors };
}

// Returns one object per data row keyed by header, plus row errors with the
// 1-based line number where the row starts. Rows with fewer columns than the
// header are padded with empty values; rows with more are rejected.
export function parseRFC4180CSV(input: string): CSVParseResult {
	const text = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
	const { records, errors } = tokenizeCSV(text);

	if (records.length === 0) {
		return { rows: [], errors, lineNumbers: [] };
	}

	const headers = records[0].fields.map(unprotectFormula);
	const rows: CSVRow[] = [];
	const lineNumbers: number[] = [];

	for (const record of records.slice(1)) {
		if (record.fields.length > headers.length) {
			errors.push({
				lineNumber: record.lineNumber,
				reason: `Expected ${headers.length} columns but found ${record.fields.length}`,
			});
			continue;
		}

		const row: CSVRow = {};
		headers.forEach((header, index) => {
			row[header] = unprotectFormula(record.fields[index] ?? "");
		});
		rows.push(row);
		lineNumbers.push(record.lineNumber);
	}

	errors.sort((x, y) => x.lineNumber - y.lineNumber);
	return { rows, errors, lineNumbers };
}

export function normalizeStepStatus(value: string | undefined): StepStatus {
	if (value === StepStatus.Passed) {
		return StepStatus.Passed;
	}

	if (value === StepStatus.Rejected) {
		return StepStatus.Rejected;
	}

	return StepStatus.Pending;
}
