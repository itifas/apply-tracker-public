"use client";

import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { usePalette } from "@/components/theme-provider";
import { panel, panelPadding, panelTitle } from "@/components/ui/styles";
import { themePalettes } from "@/lib/theme-palettes";

const MODES = [
	{ value: "light", label: "Light", Icon: Sun },
	{ value: "dark", label: "Dark", Icon: Moon },
	{ value: "system", label: "System", Icon: Monitor },
];

const option =
	"rounded-md border border-border bg-surface text-left text-textMain outline-none transition-[background-color,border-color,transform] duration-150 ease-out hover:bg-surfaceAlt active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface aria-pressed:border-primary aria-pressed:ring-1 aria-pressed:ring-primary";

export function Appearance() {
	const { theme, setTheme } = useTheme();
	const { palette, setPalette, mounted } = usePalette();
	// The saved theme is only known in the browser.
	const [themeKnown, setThemeKnown] = useState(false);
	useEffect(() => setThemeKnown(true), []);

	return (
		<section className={`${panel} ${panelPadding}`}>
			<h2 className={panelTitle}>Appearance</h2>

			<h3 id="mode-title" className="mt-5 text-sm font-semibold text-textMain">
				Light or dark
			</h3>
			<div
				role="group"
				aria-labelledby="mode-title"
				className="mt-2 grid grid-cols-3 gap-2 sm:max-w-md"
			>
				{MODES.map(({ value, label, Icon }) => (
					<button
						key={value}
						type="button"
						aria-pressed={themeKnown && theme === value}
						onClick={() => setTheme(value)}
						className={`${option} flex min-h-[44px] items-center justify-center gap-2 px-2 text-sm font-semibold`}
					>
						<Icon size={16} aria-hidden="true" />
						{label}
					</button>
				))}
			</div>

			<h3
				id="palette-title"
				className="mt-6 text-sm font-semibold text-textMain"
			>
				Colors
			</h3>
			<div
				role="group"
				aria-labelledby="palette-title"
				className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3"
			>
				{themePalettes.map((item) => (
					<button
						key={item.id}
						type="button"
						aria-pressed={mounted && palette === item.id}
						onClick={() => setPalette(item.id)}
						className={`${option} flex min-h-[44px] items-center justify-between gap-3 px-3 py-2.5 text-sm font-semibold`}
					>
						{item.name}
						<span aria-hidden="true" className="flex gap-1">
							{item.swatches.map((swatch) => (
								<span
									key={swatch}
									className="h-4 w-4 rounded-full"
									style={{ backgroundColor: swatch }}
								/>
							))}
						</span>
					</button>
				))}
			</div>
			<p className="mt-3 text-sm text-textSoft">
				Saved on this device only.
			</p>
		</section>
	);
}
