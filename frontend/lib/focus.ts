const FOCUSABLE =
	'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function focusableIn(panel: HTMLElement): HTMLElement[] {
	return Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
		(element) => element.getClientRects().length > 0,
	);
}

/**
 * Where Tab should go inside a dialog: the other end when focus is at the
 * edge or outside, or null to let the browser move it as usual.
 */
export function wrapFocus<T>(
	items: T[],
	active: T | null,
	backwards: boolean,
): T | null {
	if (items.length === 0) {
		return null;
	}
	const first = items[0];
	const last = items[items.length - 1];
	const isInside = active !== null && items.includes(active);
	if (backwards) {
		return !isInside || active === first ? last : null;
	}
	return !isInside || active === last ? first : null;
}
