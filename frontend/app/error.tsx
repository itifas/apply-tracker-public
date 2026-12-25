"use client";

import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/ui/page-header";
import { primaryButton } from "@/components/ui/styles";

export default function Error({ reset }: { error: Error; reset: () => void }) {
	return (
		<AppShell>
			<div className="mx-auto max-w-6xl">
				<PageHeader
					title="Something went wrong"
					description="This page couldn't be shown. Your data hasn't changed."
				/>
				<button type="button" className={primaryButton} onClick={reset}>
					Try again
				</button>
			</div>
		</AppShell>
	);
}
