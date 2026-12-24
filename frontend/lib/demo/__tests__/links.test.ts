import { beforeEach, describe, expect, it } from "vitest";
import { handleDemoRequest } from "@/lib/demo/api";
import { loadDB, resetDB } from "@/lib/demo/store";

const send = (method: string, path: string, body: Record<string, unknown>) =>
	handleDemoRequest(method, path, new URLSearchParams(), body);

describe("demo and desktop: application links", () => {
	beforeEach(() => resetDB());

	it("completes short links and refuses unsafe ones, like the server", async () => {
		const input = { company: "Example Corp", roleTitle: "Developer", dateApplied: "2026-01-15" };
		const count = loadDB().applications.length;
		const good = await send("POST", "/api/applications", { ...input, applicationLink: "example.com/job" });
		const app = await good.json();
		expect(app.applicationLink).toBe("https://example.com/job");

		expect((await send("POST", "/api/applications", { ...input, applicationLink: "javascript:alert(1)" })).status).toBe(400);
		expect((await send("PUT", `/api/applications/${app.id}`, { applicationLink: "data:text/html,x" })).status).toBe(400);
		expect(loadDB().applications).toHaveLength(count + 1);

		await send("PUT", `/api/applications/${app.id}`, { step1Status: "Passed" });
		expect(loadDB().applications.at(-1)?.applicationLink).toBe("https://example.com/job");
	});
});
