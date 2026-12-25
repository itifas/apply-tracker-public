import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { readBody } from "@/lib/application-input";
import { getCurrentUserId } from "@/lib/auth/server";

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
		select: { id: true },
	});
	if (!reminder) {
		return NextResponse.json({ error: "Reminder not found" }, { status: 404 });
	}

	const updated = await prisma.reminder.update({
		where: { id: reminder.id },
		data: { completed: body.completed === undefined ? true : Boolean(body.completed) },
	});

	return NextResponse.json({
		id: updated.id,
		completed: updated.completed,
	});
}
