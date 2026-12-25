import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { handleDemoRequest } from "@/lib/demo/api";

const KEY = "apply-tracker-demo-v1";

// localStorage with a size limit, like a browser.
function fakeStorage(limit: number) {
	const data = new Map<string, string>();
	return {
		data,
		getItem: (key: string) => data.get(key) ?? null,
		setItem: (key: string, value: string) => {
			if (value.length > limit) throw new Error("QuotaExceededError");
			data.set(key, value);
		},
		removeItem: (key: string) => void data.delete(key),
	};
}

const send = (method: string, path: string, body: Record<string, unknown> = {}) =>
	handleDemoRequest(method, path, new URLSearchParams(), body);
const backupWith = (notes: string) => ({
	format: "apply-tracker-backup",
	version: 1,
	applications: [{ company: "Example Corp", roleTitle: "Developer", dateApplied: "2026-01-15", notes }],
});

describe("demo and desktop: browser storage", () => {
	let storage: ReturnType<typeof fakeStorage>;
	let store: typeof import("@/lib/demo/store");

	beforeEach(async () => {
		storage = fakeStorage(20_000);
		vi.stubGlobal("window", { localStorage: storage });
		store = await import("@/lib/demo/store");
		store.resetDB();
	});
	afterEach(() => {
		store.resetDB();
		vi.unstubAllGlobals();
	});

	it("a restore that doesn't fit changes nothing, now and after a reload", async () => {
		const before = await (await send("GET", "/api/applications")).json();
		const saved = storage.data.get(KEY);

		const response = await send("POST", "/api/backup", backupWith("x".repeat(30_000)));
		expect(response.status).toBe(507);
		expect((await response.json()).error).toMatch(/nothing was changed/);

		expect(storage.data.get(KEY)).toBe(saved);
		expect(await (await send("GET", "/api/applications")).json()).toEqual(before);
	});

	it("a restore that fits is stored", async () => {
		expect((await send("POST", "/api/backup", backupWith("short"))).status).toBe(200);
		expect(JSON.parse(storage.data.get(KEY) ?? "").applications).toHaveLength(1);
	});

	it("opens data saved by an older version without losing anything", async () => {
		const { stepChanges, ...old } = store.loadDB();
		expect(stepChanges.length).toBeGreaterThan(0);
		old.reminders.forEach((reminder) => delete (reminder as Partial<typeof reminder>).completedAt);
		const id = old.applications[0].id;
		const raw = JSON.stringify(old);
		store.resetDB();
		storage.data.set(KEY, raw);

		const response = await send("PUT", `/api/applications/${id}`, { step3Status: "Rejected" });
		expect(response.status).toBe(200);
		const details = await (await send("GET", `/api/applications/${id}`)).json();
		expect(details.stepChanges).toMatchObject([{ step: 3, toStatus: "Rejected" }]);
		expect(store.loadDB().applications).toHaveLength(old.applications.length);
		expect(store.loadDB().reminders).toHaveLength(old.reminders.length);
		expect(storage.data.has(`${KEY}-unreadable`)).toBe(false);
	});

	it("sets unreadable data aside instead of overwriting it", () => {
		for (const raw of ["{broken", '{"applications":5}']) {
			storage.data.clear();
			storage.data.set(KEY, raw);
			// Forget what's in memory without touching storage.
			const kept = storage.data.get(KEY) as string;
			store.resetDB();
			storage.data.set(KEY, kept);
			store.loadDB();
			expect(storage.data.get(`${KEY}-unreadable`)).toBe(raw);
		}
	});

	it("keeps working in memory when storage is switched off", async () => {
		vi.stubGlobal("window", {
			get localStorage(): Storage {
				throw new Error("SecurityError");
			},
		});
		store.resetDB();
		expect((await send("POST", "/api/backup", backupWith("short"))).status).toBe(200);
		expect(await (await send("GET", "/api/applications")).json()).toHaveLength(1);
	});
});
