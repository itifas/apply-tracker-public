/** The logo: a line that climbs from the first station to the last. */
export function RouteMark() {
	return (
		<svg
			width="26"
			height="26"
			viewBox="0 0 26 26"
			aria-hidden="true"
			className="shrink-0"
		>
			<path
				d="M5 20 L11 20 L17 6 L21 6"
				fill="none"
				stroke="var(--primary)"
				strokeWidth="3"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
			<circle cx="5" cy="20" r="3.2" fill="var(--surface)" stroke="var(--primary)" strokeWidth="2.4" />
			<circle cx="21" cy="6" r="3.6" fill="var(--secondary)" />
		</svg>
	);
}
