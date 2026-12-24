import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUserId } from "@/lib/auth/server";
import {
	MAX_BACKUP_BYTES,
	backupFileName,
	buildBackup,
	parseBackup,
} from "@/lib/backup";

export const dynamic = "force-dynamic";

// GET: download a backup of the signed-in user's applications and reminders.
export async function GET() {
	const userId = await getCurrentUserId();
	if (!userId) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const applications = await prisma.application.findMany({
		where: { userId },
		orderBy: { dateApplied: "desc" },
	});
	const reminders = await prisma.reminder.findMany({
		where: { application: { userId } },
		orderBy: { reminderDate: "asc" },
	});

	return new NextResponse(
		JSON.stringify(buildBackup(applications, reminders), null, 2),
		{
			status: 200,
			headers: {
				"Content-Type": "application/json; charset=utf-8",
				"Content-Disposition": `attachment; filename=${backupFileName()}`,
			},
		},
	);
}

// POST: restore a backup. The whole file is checked first; then, in one
// transaction, the signed-in user's current data is replaced. Other users'
// data is never touched. New ids are made so a backup can't clash with rows
// that belong to someone else.
export async function POST(request: NextRequest) {
	const userId = await getCurrentUserId();
	if (!userId) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const tooLarge = NextResponse.json(
		{ error: "The backup file is too large (limit 5 MB)." },
		{ status: 413 },
	);
	if (Number(request.headers.get("content-length") ?? 0) > MAX_BACKUP_BYTES) {
		return tooLarge;
	}
	const raw = await request.text();
	if (new TextEncoder().encode(raw).length > MAX_BACKUP_BYTES) {
		return tooLarge;
	}

	let input: unknown;
	try {
		input = JSON.parse(raw);
	} catch {
		return NextResponse.json(
			{ error: "This isn't an Apply Tracker backup file." },
			{ status: 400 },
		);
	}

	const plan = parseBackup(input);
	if (!plan.ok) {
		return NextResponse.json({ error: plan.error }, { status: 400 });
	}

	const applicationRows = [];
	const reminderRows = [];
	for (const { reminders, ...application } of plan.applications) {
		const id = randomUUID();
		applicationRows.push({ ...application, id, userId });
		for (const reminder of reminders) {
			reminderRows.push({ ...reminder, id: randomUUID(), applicationId: id });
		}
	}

	await prisma.$transaction([
		prisma.reminder.deleteMany({ where: { application: { userId } } }),
		prisma.application.deleteMany({ where: { userId } }),
		prisma.application.createMany({ data: applicationRows }),
		prisma.reminder.createMany({ data: reminderRows }),
	]);

	return NextResponse.json({
		restoredApplications: applicationRows.length,
		restoredReminders: reminderRows.length,
	});
}
