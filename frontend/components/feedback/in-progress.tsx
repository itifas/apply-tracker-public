import { TrafficCone } from "lucide-react";
import type { ReactNode } from "react";

// "Works ahead" tape for features that aren't built yet: yellow and navy
// stripes, like the barrier tape around roadworks on a route.

function CautionTape({
	label = "Coming soon",
	className = "",
}: {
	label?: string;
	className?: string;
}) {
	return (
		<div className={`caution-tape ${className}`}>
			<span className="caution-tape__label">
				<TrafficCone size={15} aria-hidden="true" />
				{label}
			</span>
		</div>
	);
}

// Page-level notice: a straight strip of tape with a short explanation.
export function InProgressNotice({
	title,
	children,
}: {
	title: string;
	children?: ReactNode;
}) {
	return (
		<div
			role="note"
			className="mb-8 overflow-hidden rounded-lg border border-border bg-surface"
		>
			<CautionTape label={title} className="caution-tape--strip" />
			{children && (
				<p className="px-5 py-4 text-sm text-textSoft">{children}</p>
			)}
		</div>
	);
}

// Small label for a heading whose feature isn't finished.
export function InProgressBadge({ label = "Coming soon" }: { label?: string }) {
	return (
		<span className="caution-badge">
			<TrafficCone size={12} aria-hidden="true" />
			{label}
		</span>
	);
}
