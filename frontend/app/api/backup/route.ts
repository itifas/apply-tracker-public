import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUserId } from "@/lib/auth/server";
import {
	BACKUP_TOO_LARGE,
	MAX_BACKUP_BYTES,
	backupFileName,
	buildBackup,
	parseBackup,
	toTrackerData,
} from "@/lib/backup";

export const dynamic = "force-dynamic";

// GET: download a backup of the signed-in user's applications and everything in them.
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
	const stepChanges = await prisma.stepChange.findMany({
		where: { application: { userId } },
		orderBy: { changedAt: "asc" },
	});

	return new NextResponse(
		JSON.stringify(
			buildBackup({ applications, reminders, stepChanges }),
			null,
			2,
		),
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
		{ error: BACKUP_TOO_LARGE },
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

	const data = toTrackerData(plan.applications, userId, randomUUID);

	await prisma.$transaction([
		// Deleting an application also deletes its step changes.
		prisma.reminder.deleteMany({ where: { application: { userId } } }),
		prisma.application.deleteMany({ where: { userId } }),
		prisma.application.createMany({ data: data.applications }),
		prisma.reminder.createMany({ data: data.reminders }),
		prisma.stepChange.createMany({ data: data.stepChanges }),
	]);

	return NextResponse.json({
		restoredApplications: data.applications.length,
		restoredReminders: data.reminders.length,
	});
}
