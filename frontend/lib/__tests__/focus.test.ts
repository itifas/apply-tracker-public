import { describe, expect, it } from "vitest";
import { wrapFocus } from "@/lib/focus";

describe("wrapFocus", () => {
	const items = ["close", "field", "save"];

	it("wraps at both ends", () => {
		expect(wrapFocus(items, "save", false)).toBe("close");
		expect(wrapFocus(items, "close", true)).toBe("save");
	});

	it("leaves moves inside the dialog to the browser", () => {
		expect(wrapFocus(items, "close", false)).toBeNull();
		expect(wrapFocus(items, "field", false)).toBeNull();
		expect(wrapFocus(items, "save", true)).toBeNull();
	});

	it("brings focus back when it is outside", () => {
		expect(wrapFocus(items, "page link", false)).toBe("close");
		expect(wrapFocus(items, null, true)).toBe("save");
	});

	it("handles one item and none", () => {
		expect(wrapFocus(["only"], "only", false)).toBe("only");
		expect(wrapFocus([], null, false)).toBeNull();
	});
});
