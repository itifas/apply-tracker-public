import type { ReactNode } from "react";

/** One line in a settings list: what it is on the left, the action on the right. */
export function SettingsRow({
	title,
	description,
	children,
}: {
	title: string;
	description: ReactNode;
	children: ReactNode;
}) {
	return (
		<li className="flex flex-col items-start gap-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
			<div className="min-w-0">
				<h3 className="font-bold text-textMain">{title}</h3>
				<p className="mt-0.5 text-sm text-textSoft">{description}</p>
			</div>
			<div className="shrink-0">{children}</div>
		</li>
	);
}
