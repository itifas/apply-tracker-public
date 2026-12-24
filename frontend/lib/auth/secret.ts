// Rules for AUTH_SECRET, the key that signs session cookies. Shared by the
// middleware (Edge runtime), the API routes and scripts/prepare-server.ts, so
// it must not import anything Node-only.

export const MIN_AUTH_SECRET_LENGTH = 32;

// Published in this repository, so anyone could sign a valid session with them.
const DEVELOPMENT_SECRET = "jobs-tracker-development-session-secret";
const PUBLIC_SECRETS = [
	"replace-with-a-long-random-session-secret",
	DEVELOPMENT_SECRET,
];

/** Returns why the secret can't be used, or null when it is fine. */
export function getAuthSecretProblem(secret: string | undefined) {
	const value = secret?.trim() ?? "";
	if (!value) {
		return "AUTH_SECRET is missing or empty.";
	}
	// "includes" also catches the example value wrapped in quotes.
	if (PUBLIC_SECRETS.some((example) => value.toLowerCase().includes(example))) {
		return "AUTH_SECRET is still an example value that is public in the source code.";
	}
	if (value.length < MIN_AUTH_SECRET_LENGTH) {
		return `AUTH_SECRET is too short: use at least ${MIN_AUTH_SECRET_LENGTH} random characters.`;
	}
	return null;
}

/** Returns the signing secret, or "" when no safe secret is configured. */
export function getAuthSecret() {
	const secret = process.env.AUTH_SECRET;
	if (secret && !getAuthSecretProblem(secret)) {
		return secret;
	}

	// Only `npm run dev` may run without a secret. A secret that is set but
	// unsafe is never replaced by the development one.
	if (process.env.NODE_ENV === "development" && !secret?.trim()) {
		return DEVELOPMENT_SECRET;
	}

	return "";
}
