import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const saved: Array<Record<string, unknown>> = [];
const date = new Date("2026-01-15T00:00:00.000Z");
const row = (data: Record<string, unknown>) => ({
	id: "a1",
	company: "Example Corp",
	roleTitle: "Developer",
	dateApplied: date,
	createdAt: date,
	updatedAt: date,
	...data,
});

vi.mock("@/lib/auth/server", () => ({ getCurrentUserId: vi.fn(async () => "user_a") }));
vi.mock("@/lib/db", () => ({
	prisma: {
		application: {
			create: vi.fn(async ({ data }) => (saved.push(data), row(data))),
			findFirst: vi.fn(async () => ({
				...row({ applicationLink: "https://example.com/old" }),
				stepChanges: [],
			})),
			update: vi.fn(async ({ data }) => (saved.push(data), row(data))),
		},
	},
}));

const { POST } = await import("@/app/api/applications/route");
const { PUT } = await import("@/app/api/applications/[id]/route");

const request = (method: string, body: unknown) =>
	new NextRequest("http://localhost/api/applications", {
		method,
		body: JSON.stringify(body),
	});
const create = (applicationLink: string) =>
	POST(request("POST", { company: "Example Corp", roleTitle: "Developer", dateApplied: "2026-01-15", applicationLink }));
const update = (body: unknown) => PUT(request("PUT", body), { params: { id: "a1" } });

describe("application links in the API", () => {
	beforeEach(() => {
		saved.length = 0;
	});

	it("completes a link without https://", async () => {
		expect((await create("jobs.example.com/1")).status).toBe(201);
		expect(saved[0].applicationLink).toBe("https://jobs.example.com/1");
	});

	it("refuses unsafe links and saves nothing", async () => {
		expect((await create("javascript:alert(1)")).status).toBe(400);
		expect((await update({ applicationLink: "javascript:alert(1)" })).status).toBe(400);
		expect(saved).toHaveLength(0);
	});

	it("leaves the link alone when it isn't part of the change", async () => {
		expect((await update({ step1Status: "Passed" })).status).toBe(200);
		expect(saved[0]).not.toHaveProperty("applicationLink");
	});

	it("can clear the link", async () => {
		await update({ applicationLink: "" });
		expect(saved[0].applicationLink).toBeNull();
	});
});
