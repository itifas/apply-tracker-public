import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { missingFollowUps } from "@/lib/follow-ups";
import { toReminderRecord } from "@/lib/mappers";
import { isReminderType, parseDate, readBody } from "@/lib/application-input";
import { getCurrentUserId } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

export async function GET() {
	const userId = await getCurrentUserId();
	if (!userId) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const reminders = await prisma.reminder.findMany({
		where: { application: { userId } },
		include: { application: true },
		orderBy: { reminderDate: "asc" },
	});

	return NextResponse.json(
		reminders.map((reminder) => ({
			...toReminderRecord(reminder),
			company: reminder.application.company,
			roleTitle: reminder.application.roleTitle,
		})),
	);
}

export async function POST(request: NextRequest) {
	const userId = await getCurrentUserId();
	if (!userId) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const body = await readBody(request);
	const application = await prisma.application.findFirst({
		where: { id: String(body.applicationId ?? ""), userId },
		select: { id: true },
	});
	if (!application) {
		return NextResponse.json(
			{ error: "Application not found" },
			{ status: 404 },
		);
	}

	const reminderDate = parseDate(body.reminderDate);
	if (!reminderDate || !isReminderType(body.reminderType)) {
		return NextResponse.json(
			{ error: "Please provide a valid date and type." },
			{ status: 400 },
		);
	}

	const reminder = await prisma.reminder.create({
		data: {
			applicationId: application.id,
			reminderDate,
			reminderType: body.reminderType,
			completed: false,
		},
	});

	return NextResponse.json(toReminderRecord(reminder), { status: 201 });
}

/** Adds the usual follow-ups that are still missing. */
export async function PUT() {
	const userId = await getCurrentUserId();
	if (!userId) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const [applications, reminders] = await Promise.all([
		prisma.application.findMany({ where: { userId } }),
		prisma.reminder.findMany({ where: { application: { userId } } }),
	]);
	const { count } = await prisma.reminder.createMany({
		data: missingFollowUps(applications, reminders),
		skipDuplicates: true,
	});

	return NextResponse.json({ created: count });
}
