import { toContactLink } from "@/lib/links";

/** Contact details as typed, clickable when they're an email, phone or link. */
export function ContactInfo({ info }: { info: string }) {
	const link = toContactLink(info);
	if (!link) {
		return <>{info}</>;
	}
	return (
		<a
			href={link.href}
			{...(link.kind === "web"
				? { target: "_blank", rel: "noopener noreferrer" }
				: {})}
			className="inline-block min-h-[24px] rounded-sm font-semibold text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary"
		>
			{info}
		</a>
	);
}
