import Link from "next/link";
import { primaryButton, secondaryButton } from "@/components/ui/styles";

export default function NotFound() {
	return (
		<main className="flex min-h-screen items-center justify-center bg-background px-6 py-12">
			<div className="w-full max-w-md">
				<h1 className="text-[34px] font-extrabold leading-tight tracking-[-0.02em] text-textMain">
					There&apos;s no page here
				</h1>
				<p className="mt-2 text-textSoft">
					The link is wrong or the page has moved. Your applications are safe.
				</p>
				<div className="mt-6 flex flex-wrap gap-2">
					<Link href="/dashboard" className={primaryButton}>
						Go to dashboard
					</Link>
					<Link href="/applications" className={secondaryButton}>
						Open applications
					</Link>
				</div>
			</div>
		</main>
	);
}
