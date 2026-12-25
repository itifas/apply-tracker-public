import Link from "next/link";
import { InProgressNotice } from "@/components/feedback/in-progress";
import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/ui/page-header";
import {
	panel,
	panelPadding,
	panelTitle,
	secondaryButton,
} from "@/components/ui/styles";

const PLANS = [
	["Interview invitations", "The step is marked and the date is saved."],
	["Rejections", "The application is closed."],
	["Offers", "The application moves to Offer."],
];

export default function EmailIntegrationPage() {
	return (
		<AppShell>
			<div className="mx-auto max-w-4xl">
				<PageHeader title="Email" />
				<InProgressNotice title="Coming soon">
					Apply Tracker can&apos;t read email yet, and it isn&apos;t connected to
					any mailbox. Until then, change the steps of an application yourself.
				</InProgressNotice>
				<section className={`${panel} ${panelPadding}`}>
					<h2 className={panelTitle}>What it will do</h2>
					<dl className="mt-4 divide-y divide-border">
						{PLANS.map(([title, text]) => (
							<div
								key={title}
								className="grid gap-x-6 py-3 sm:grid-cols-[200px_1fr]"
							>
								<dt className="font-bold text-textMain">{title}</dt>
								<dd className="text-textSoft">{text}</dd>
							</div>
						))}
					</dl>
					<Link href="/applications" className={`${secondaryButton} mt-4`}>
						Open applications
					</Link>
				</section>
			</div>
		</AppShell>
	);
}
