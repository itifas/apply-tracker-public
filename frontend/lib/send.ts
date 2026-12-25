/**
 * Sends JSON to the app's API and returns the answer. Throws an Error with a
 * message that can be shown to the person.
 */
export async function send<T = unknown>(
	method: "POST" | "PUT" | "PATCH" | "DELETE",
	url: string,
	body?: unknown,
): Promise<T> {
	let response: Response;
	try {
		response = await fetch(url, {
			method,
			headers: { "Content-Type": "application/json" },
			...(body === undefined ? {} : { body: JSON.stringify(body) }),
		});
	} catch {
		throw new Error("Please check your connection and try again.");
	}
	const result = (await response.json().catch(() => null)) as
		| (T & { error?: string })
		| null;
	if (!response.ok || result === null) {
		throw new Error(result?.error ?? "Please try again.");
	}
	return result;
}

export function errorText(error: unknown): string {
	return error instanceof Error ? error.message : "Please try again.";
}
