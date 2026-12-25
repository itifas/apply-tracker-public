import { CalendarPanel } from "@/components/follow-ups/calendar-panel";
import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/ui/page-header";

export default function CalendarIntegrationPage() {
	return (
		<AppShell>
			<div className="mx-auto max-w-6xl">
				<PageHeader title="Calendar" />
				<div className="max-w-2xl">
					<CalendarPanel />
				</div>
			</div>
		</AppShell>
	);
}
