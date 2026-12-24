// Links people type or import: job postings, contact details and the page to
// return to after signing in. Everything that ends up in an href goes through
// here, so a stored "javascript:" address can never be clicked and an address
// without https:// doesn't open a page inside the app.

const HAS_SCHEME = /^[a-z][a-z0-9+.-]*:/i;
const LOOKS_LIKE_DOMAIN = /^[^\s/?#@:]+\.[^\s/?#@:.]{2,}(:\d+)?([/?#]\S*)?$/;

/** The full http(s) address, or null when the text isn't a web address. */
export function toWebUrl(value: string | null | undefined): string | null {
	const text = value?.trim();
	if (!text || /\s/.test(text)) {
		return null;
	}

	const isDomain = LOOKS_LIKE_DOMAIN.test(text);
	if (!isDomain && !HAS_SCHEME.test(text)) {
		return null;
	}
	try {
		const url = new URL(isDomain ? `https://${text}` : text);
		const isWeb = url.protocol === "https:" || url.protocol === "http:";
		// A sign-in part ("https://bank.example@evil.example") hides the real site.
		return isWeb && url.hostname && !url.username && !url.password
			? url.href
			: null;
	} catch {
		return null;
	}
}

export const LINK_ERROR =
	"The application link must be a web address, such as https://example.com/job.";

/**
 * What to store for a link someone entered: null when empty, the text itself
 * when it is already complete, and with https:// in front when that is missing.
 * Returns undefined when it can't be used as a link.
 */
export function linkToStore(value: unknown): string | null | undefined {
	const text = String(value ?? "").trim();
	if (!text) {
		return null;
	}
	const url = toWebUrl(text);
	if (!url) {
		return undefined;
	}
	return /^https?:\/\//i.test(text) ? text : url;
}

const EMAIL = /[^\s@<>()[\],;:"?&]+@[^\s@<>()[\],;:"?&]+\.[^\s@<>()[\],;:"?&.]+/g;

/** Email, phone or web link for a contact, or null to show it as plain text. */
export function toContactLink(
	value: string | null | undefined,
): { kind: "email" | "phone" | "web"; href: string } | null {
	const text = value?.trim();
	if (!text) {
		return null;
	}

	// Also finds the address in "Jane Doe <jane@example.com>".
	const emails = text.match(EMAIL);
	if (emails?.length === 1 && !text.includes("://")) {
		const [name, domain] = emails[0].split("@");
		return {
			kind: "email",
			href: `mailto:${encodeURIComponent(name)}@${encodeURIComponent(domain)}`,
		};
	}

	const digits = text.replace(/\D/g, "");
	if (/^\+?[\d\s().\-/]+$/.test(text) && digits.length >= 5 && digits.length <= 15) {
		return { kind: "phone", href: `tel:${text.startsWith("+") ? "+" : ""}${digits}` };
	}

	const web = toWebUrl(text);
	return web ? { kind: "web", href: web } : null;
}

/** The page to open after signing in. Never leaves this site. */
export function toLocalPath(
	next: string | null | undefined,
	origin: string,
	fallback = "/dashboard",
): string {
	if (!next?.startsWith("/")) {
		return fallback;
	}
	try {
		// "//evil.example" and "/\evil.example" start with "/" but are other sites.
		const url = new URL(next, origin);
		return url.origin === origin
			? `${url.pathname}${url.search}${url.hash}`
			: fallback;
	} catch {
		return fallback;
	}
}
