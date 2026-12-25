import type { ReactNode } from "react";

export function PageHeader({
	title,
	description,
	children,
}: {
	title: string;
	description?: ReactNode;
	/** Buttons, on the right on wide screens. */
	children?: ReactNode;
}) {
	return (
		<header className="flex flex-col gap-5 pb-8 pt-2 md:flex-row md:items-end md:justify-between">
			<div className="min-w-0">
				<h1 className="text-balance text-[28px] font-extrabold leading-[1.15] tracking-[-0.02em] text-textMain sm:text-[34px]">
					{title}
				</h1>
				{description && <p className="mt-2 text-textSoft">{description}</p>}
			</div>
			{children && <div className="flex flex-wrap gap-2">{children}</div>}
		</header>
	);
}
