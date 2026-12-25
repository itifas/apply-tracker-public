// Shared looks of the Wayfinding design (first used on the dashboard).

const focusRing =
	"outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const button = `inline-flex min-h-[40px] items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-bold sm:px-4 transition-[background-color,border-color,transform] duration-150 ease-out active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 ${focusRing}`;

export const primaryButton = `${button} bg-primary text-onPrimary hover:bg-primaryHover`;
export const secondaryButton = `${button} border border-border bg-surface text-textMain hover:bg-surfaceAlt`;
export const dangerButton = `${button} bg-danger text-onPrimary hover:opacity-90`;
export const iconButton = `inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-textSoft transition-[background-color,color,transform] duration-150 ease-out hover:bg-surfaceAlt hover:text-textMain active:scale-[0.94] ${focusRing}`;
export const textLink = `rounded-sm text-sm font-semibold text-primary underline-offset-4 hover:underline ${focusRing}`;

export const panel = "rounded-lg border border-border bg-surface";
export const panelPadding = "px-5 py-6 sm:px-8";
export const panelTitle =
	"text-xl font-extrabold tracking-[-0.01em] text-textMain";

/** Inputs, dropdowns and text areas. 16px on phones, so iOS doesn't zoom in. */
export const field =
	"min-h-[40px] w-full rounded-md border border-border bg-surface px-3 py-2 text-base text-textMain outline-none placeholder:text-textSoft focus:border-primary focus:ring-1 focus:ring-primary disabled:opacity-60 sm:text-sm";
export const fieldLabel = "mb-1.5 block text-sm font-semibold text-textMain";
