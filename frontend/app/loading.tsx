import { AppShell } from "@/components/layout/app-shell";
import { LoadingNotice } from "@/components/ui/notices";

export default function Loading() {
	return (
		<AppShell>
			<div className="mx-auto max-w-6xl">
				<LoadingNotice>Loading…</LoadingNotice>
			</div>
		</AppShell>
	);
}
