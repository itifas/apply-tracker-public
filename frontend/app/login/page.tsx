"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { RouteMark } from "@/components/layout/route-mark";
import {
	field,
	fieldLabel,
	panel,
	primaryButton,
	textLink,
} from "@/components/ui/styles";
import { isDemoMode } from "@/lib/demo/config";
import { toLocalPath } from "@/lib/links";
import { errorText, send } from "@/lib/send";

export default function LoginPage() {
	const router = useRouter();
	const [username, setUsername] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setError(null);
		setIsSubmitting(true);

		try {
			await send("POST", "/api/auth/login", { username, password });
		} catch (reason) {
			setError(errorText(reason));
			setIsSubmitting(false);
			return;
		}

		const next = new URLSearchParams(window.location.search).get("next");
		router.replace(toLocalPath(next, window.location.origin));
		router.refresh();
	}

	return (
		<main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
			<div className={`${panel} w-full max-w-md`}>
				<div className="px-6 pt-8 sm:px-8">
					<div className="flex items-center gap-3">
						<RouteMark />
						<h1 className="text-2xl font-extrabold tracking-[-0.02em] text-textMain">
							Apply Tracker
						</h1>
					</div>
					<p className="mt-2 text-textSoft">
						{isDemoMode
							? "Demo: any username and password works."
							: "Sign in to continue."}
					</p>
				</div>

				<form onSubmit={handleSubmit} className="space-y-5 px-6 py-7 sm:px-8">
					<div>
						<label htmlFor="username" className={fieldLabel}>
							Username
						</label>
						<input
							id="username"
							name="username"
							type="text"
							autoComplete="username"
							autoCapitalize="none"
							value={username}
							onChange={(event) => setUsername(event.target.value)}
							className={field}
							required
						/>
					</div>

					<div>
						<label htmlFor="password" className={fieldLabel}>
							Password
						</label>
						<input
							id="password"
							name="password"
							type="password"
							autoComplete="current-password"
							value={password}
							onChange={(event) => setPassword(event.target.value)}
							className={field}
							required
						/>
					</div>

					{error && (
						<p role="alert" className="text-sm font-semibold text-danger">
							{error}
						</p>
					)}

					<button
						type="submit"
						disabled={isSubmitting}
						className={`${primaryButton} w-full`}
					>
						{isSubmitting && <Loader2 size={16} className="animate-spin" />}
						Sign in
					</button>
				</form>
				<p className="border-t border-border px-6 py-4 text-sm text-textSoft sm:px-8">
					By signing in you agree to the{" "}
					<Link href="/terms" className={textLink}>
						terms
					</Link>
					. The{" "}
					<Link href="/privacy" className={textLink}>
						privacy notice
					</Link>{" "}
					says how your data is handled.
				</p>
			</div>
		</main>
	);
}
