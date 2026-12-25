"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { textLink } from "@/components/ui/styles";
import { recallListQuery } from "@/lib/list-filters";

/** Goes back to the Applications list with the search and filters it had. */
export function BackToList() {
	const [query, setQuery] = useState("");

	useEffect(() => {
		setQuery(recallListQuery());
	}, []);

	return (
		<Link
			href={`/applications${query}`}
			className={`${textLink} mb-4 inline-flex min-h-[32px] items-center gap-2`}
		>
			<ArrowLeft size={16} aria-hidden="true" />
			Back to applications
		</Link>
	);
}
