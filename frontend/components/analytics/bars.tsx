import { format } from "date-fns";
import { percent } from "@/lib/analytics";

type Bar = { label: string; count: number; color?: string };

/** Horizontal bars with the name and the number written next to each. */
export function Bars({ items, total }: { items: Bar[]; total: number }) {
	return (
		<ul className="mt-5 space-y-4">
			{items.map(({ label, count, color = "var(--primary)" }) => (
				<li key={label}>
					<div className="flex items-baseline justify-between gap-4 text-sm">
						<span className="font-semibold text-textMain">{label}</span>
						<span className="tabular-nums text-textSoft">
							<span className="font-bold text-textMain">{count}</span>{" "}
							({percent(count, total)}%)
						</span>
					</div>
					<div
						aria-hidden="true"
						className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-surfaceAlt"
					>
						<div
							className="h-full rounded-full"
							style={{
								width: `${total === 0 ? 0 : (count / total) * 100}%`,
								background: color,
							}}
						/>
					</div>
				</li>
			))}
		</ul>
	);
}

/** One column per month, with the number on top. */
export function MonthColumns({
	months,
}: {
	months: Array<{ date: Date; count: number }>;
}) {
	const highest = Math.max(...months.map((month) => month.count), 1);

	return (
		<ol className="mt-6 flex items-end gap-1 sm:gap-3">
			{months.map(({ date, count }, index) => (
				<li key={date.toISOString()} className="min-w-0 flex-1 text-center">
					<span className="sr-only">
						{format(date, "MMMM yyyy")}: {count}
					</span>
					<div aria-hidden="true">
						<div className="flex h-44 flex-col justify-end border-b border-border">
							<span
								className={`mb-1 text-sm tabular-nums ${count > 0 ? "font-bold text-textMain" : "text-textSoft"}`}
							>
								{count}
							</span>
							<div
								className="mx-auto w-full max-w-[44px] rounded-t bg-primary"
								style={{ height: `${(count / highest) * 82}%` }}
							/>
						</div>
						<span className="mt-2 block text-xs text-textSoft">
							{format(date, "MMM")}
						</span>
						<span className="block h-4 text-xs text-textSoft">
							{index === 0 || date.getMonth() === 0 ? format(date, "yyyy") : ""}
						</span>
					</div>
				</li>
			))}
		</ol>
	);
}
