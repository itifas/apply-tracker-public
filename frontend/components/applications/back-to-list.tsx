"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { recallListQuery } from "@/lib/list-filters";

/** Goes back to the Applications list with the search and filters it had. */
export function BackToList({ className }: { className: string }) {
	const [query, setQuery] = useState("");

	useEffect(() => {
		setQuery(recallListQuery());
	}, []);

	return (
		<Link href={`/applications${query}`} className={className}>
			<ArrowLeft size={16} aria-hidden="true" />
			Back to Applications
		</Link>
	);
}
