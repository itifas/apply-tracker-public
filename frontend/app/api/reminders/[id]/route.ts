import { NextRequest, NextResponse } from "next/server";
import { isReminderType, parseDate, readBody } from "@/lib/application-input";
import { completion } from "@/lib/follow-ups";
import { getCurrentUserId } from "@/lib/auth/server";
import { prisma } from "@/lib/db";
import { toReminderRecord } from "@/lib/mappers";

export const dynamic = "force-dynamic";

export async function PATCH(
	request: NextRequest,
	{ params }: { params: { id: string } },
) {
	const userId = await getCurrentUserId();
	if (!userId) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const body = await readBody(request);
	const reminder = await prisma.reminder.findFirst({
		where: { id: params.id, application: { userId } },
		include: { application: true },
	});

	if (!reminder) {
		return NextResponse.json({ error: "Reminder not found" }, { status: 404 });
	}

	const reminderDate = body.reminderDate
		? parseDate(body.reminderDate)
		: reminder.reminderDate;
	if (!reminderDate) {
		return NextResponse.json(
			{ error: "Please provide a valid reminder date." },
			{ status: 400 },
		);
	}

	const updated = await prisma.reminder.update({
		where: { id: reminder.id },
		data: {
			reminderDate,
			...(isReminderType(body.reminderType)
				? { reminderType: body.reminderType }
				: {}),
			...(body.completed !== undefined
				? completion(reminder, Boolean(body.completed))
				: {}),
		},
	});

	return NextResponse.json({
		...toReminderRecord(updated),
		company: reminder.application.company,
		roleTitle: reminder.application.roleTitle,
	});
}
