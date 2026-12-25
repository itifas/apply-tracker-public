"use client";

import type { ReactNode } from "react";
import { primaryButton } from "@/components/ui/styles";

export function LoadingNotice({ children }: { children: ReactNode }) {
	return (
		<p className="py-24 text-textSoft" role="status">
			{children}
		</p>
	);
}

export function ErrorNotice({
	title,
	onRetry,
}: {
	title: string;
	onRetry: () => void;
}) {
	return (
		<div className="py-24" role="alert">
			<p className="text-lg font-bold text-textMain">{title}</p>
			<p className="mt-1 text-textSoft">Check your connection, then try again.</p>
			<button type="button" onClick={onRetry} className={`${primaryButton} mt-5`}>
				Try again
			</button>
		</div>
	);
}
