import type { Metadata } from "next";

// Pages nested under /applications keep the "| Apply Tracker" suffix.
export const metadata: Metadata = {
	title: {
		absolute: "Applications | Apply Tracker",
		template: "%s | Apply Tracker",
	},
};

export default function Layout({ children }: { children: React.ReactNode }) {
	return children;
}
