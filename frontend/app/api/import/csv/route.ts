import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { MAX_IMPORT_BYTES, byteLength, planCSVImport } from "@/lib/csv-import";
import { computeFinalStatus } from "@/lib/status/status";
import { getCurrentUserId } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

// The JSON wrapper adds a little to the CSV size, so allow some headroom.
const MAX_BODY_BYTES = MAX_IMPORT_BYTES + 64 * 1024;

function tooLarge(message: string) {
	return NextResponse.json({ error: message }, { status: 413 });
}

export async function POST(request: NextRequest) {
	const userId = await getCurrentUserId();
	if (!userId) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const sizeMessage = `The CSV is too large. The limit is ${MAX_IMPORT_BYTES / 1024 / 1024} MB.`;
	if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
		return tooLarge(sizeMessage);
	}

	const rawBody = await request.text();
	if (byteLength(rawBody) > MAX_BODY_BYTES) {
		return tooLarge(sizeMessage);
	}

	let csvData = "";
	try {
		const body = JSON.parse(rawBody) as { csvData?: unknown };
		csvData = typeof body.csvData === "string" ? body.csvData : "";
	} catch {
		return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
	}

	const existing = await prisma.application.findMany({
		where: { userId },
		select: { company: true, roleTitle: true, dateApplied: true },
	});

	const plan = planCSVImport(csvData, existing);
	if (!plan.ok) {
		return tooLarge(plan.error);
	}

	const { summary } = plan;
	for (const { lineNumber, application } of plan.applications) {
		try {
			await prisma.application.create({
				data: {
					...application,
					userId,
					finalStatus: computeFinalStatus(application),
				},
			});
			summary.created += 1;
		} catch (error) {
			summary.skipped += 1;
			summary.errors.push({
				lineNumber,
				reason: `Could not be saved: ${
					error instanceof Error ? error.message : "unknown error"
				}`,
			});
		}
	}

	return NextResponse.json(summary);
}
