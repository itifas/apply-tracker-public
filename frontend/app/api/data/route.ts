import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUserId } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

/** The word the person types in Settings to confirm. Checked here too. */
const DELETE_ALL_CONFIRMATION = "DELETE";

// Deletes every application and reminder that belongs to the signed-in
// user. Other users' data and the login itself are left alone.
export async function DELETE(request: NextRequest) {
	const userId = await getCurrentUserId();
	if (!userId) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const body = (await request.json().catch(() => null)) as {
		confirm?: unknown;
	} | null;
	if (body?.confirm !== DELETE_ALL_CONFIRMATION) {
		return NextResponse.json(
			{ error: `Type ${DELETE_ALL_CONFIRMATION} to confirm.` },
			{ status: 400 },
		);
	}

	const [reminders, applications] = await prisma.$transaction([
		prisma.reminder.deleteMany({ where: { application: { userId } } }),
		prisma.application.deleteMany({ where: { userId } }),
	]);

	return NextResponse.json({
		deletedApplications: applications.count,
		deletedReminders: reminders.count,
	});
}
