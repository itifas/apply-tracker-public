import type { Metadata } from "next";

export const metadata: Metadata = { title: "Add application" };

export default function Layout({ children }: { children: React.ReactNode }) {
	return children;
}
