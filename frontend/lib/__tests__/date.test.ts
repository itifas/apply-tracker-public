import { afterEach, describe, expect, it } from "vitest";
import { formatDate, toDay } from "@/lib/utils/date";

const zone = process.env.TZ;
afterEach(() => {
	if (zone === undefined) delete process.env.TZ;
	else process.env.TZ = zone;
});

describe("saved dates", () => {
	it.each(["UTC", "America/Los_Angeles", "Asia/Nicosia", "Pacific/Auckland"])(
		"show the same day in %s",
		(timeZone) => {
			process.env.TZ = timeZone;
			expect(formatDate("2026-03-10T00:00:00.000Z")).toBe("Mar 10, 2026");
			expect(toDay("2026-03-10T00:00:00.000Z").getDate()).toBe(10);
		},
	);

	it("show a dash when missing or broken", () => {
		expect(formatDate(null)).toBe("-");
		expect(formatDate("not a date")).toBe("-");
	});
});
