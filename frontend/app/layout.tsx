import type { Metadata } from "next";
import "@fontsource-variable/overpass";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { ToastProvider } from "@/components/feedback/toast";
import { DemoFetchInstaller } from "@/components/demo/demo-mode";

export const metadata: Metadata = {
	metadataBase: new URL(
		process.env.NEXT_PUBLIC_SITE_URL ?? "https://tracker.iakovostifas.com",
	),
	title: {
		default: "Apply Tracker",
		template: "%s | Apply Tracker",
	},
	description: "Track job applications, interview stages and follow-ups.",
	// The app is reached from the portfolio, not from search: keep every page
	// out of search results. Cloudflare also sends X-Robots-Tag (cloudflare/_headers).
	robots: {
		index: false,
		follow: false,
	},
	openGraph: {
		title: "Apply Tracker",
		description: "See where every job application stands.",
		siteName: "Apply Tracker",
		type: "website",
	},
	twitter: { card: "summary_large_image" },
};

export default function RootLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<html lang="en" data-palette="wayfinding" suppressHydrationWarning>
			<body>
				<DemoFetchInstaller />
				<ThemeProvider>
					<ToastProvider>{children}</ToastProvider>
				</ThemeProvider>
			</body>
		</html>
	);
}
