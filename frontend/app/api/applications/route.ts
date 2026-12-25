import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { toApplicationRecord } from "@/lib/mappers";
import { computeFinalStatus } from "@/lib/status/status";
import { getCurrentUserId } from "@/lib/auth/server";
import { parseNewApplication, readBody } from "@/lib/application-input";

export const dynamic = "force-dynamic";

const sortableFields = [
	"dateApplied",
	"company",
	"roleTitle",
	"createdAt",
] as const;

export async function GET(request: NextRequest) {
	const userId = await getCurrentUserId();
	if (!userId) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const searchParams = request.nextUrl.searchParams;
	const query = searchParams.get("q") ?? "";
	const status = searchParams.get("status") ?? "all";
	const sortBy = searchParams.get("sortBy") as
		| (typeof sortableFields)[number]
		| null;
	const sortDirection =
		searchParams.get("sortDirection") === "asc" ? "asc" : "desc";

	const applications = await prisma.application.findMany({
		where: {
			userId,
			...(query
				? {
						OR: [
							{ company: { contains: query, mode: "insensitive" } },
							{ roleTitle: { contains: query, mode: "insensitive" } },
							{ location: { contains: query, mode: "insensitive" } },
							{ source: { contains: query, mode: "insensitive" } },
						],
					}
				: {}),
		},
		orderBy: {
			[sortableFields.includes(sortBy ?? "dateApplied")
				? (sortBy ?? "dateApplied")
				: "dateApplied"]: sortDirection,
		},
	});

	// Filtered here, not in the database: the status depends on today's date.
	return NextResponse.json(
		applications
			.map(toApplicationRecord)
			.filter((app) => status === "all" || app.finalStatus === status),
	);
}

export async function POST(request: NextRequest) {
	const userId = await getCurrentUserId();
	if (!userId) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const input = parseNewApplication(await readBody(request));
	if (!input.ok) {
		return NextResponse.json({ error: input.error }, { status: 400 });
	}

	const created = await prisma.application.create({
		data: {
			...input.data,
			userId,
			finalStatus: computeFinalStatus(input.data),
		},
	});

	return NextResponse.json(toApplicationRecord(created), { status: 201 });
}
