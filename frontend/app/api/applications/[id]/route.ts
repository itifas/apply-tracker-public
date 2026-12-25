import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { toApplicationDetails, toApplicationRecord } from "@/lib/mappers";
import { planStepChanges } from "@/lib/step-history";
import { computeFinalStatus } from "@/lib/status/status";
import { getCurrentUserId } from "@/lib/auth/server";
import { parseApplicationChanges, readBody } from "@/lib/application-input";

export const dynamic = "force-dynamic";

export async function GET(
	_: NextRequest,
	{ params }: { params: { id: string } },
) {
	const userId = await getCurrentUserId();
	if (!userId) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const app = await prisma.application.findFirst({
		where: { id: params.id, userId },
		include: { stepChanges: true },
	});
	if (!app) {
		return NextResponse.json(
			{ error: "Application not found" },
			{ status: 404 },
		);
	}

	return NextResponse.json(toApplicationDetails(app, app));
}

export async function PUT(
	request: NextRequest,
	{ params }: { params: { id: string } },
) {
	const userId = await getCurrentUserId();
	if (!userId) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const existing = await prisma.application.findFirst({
		where: { id: params.id, userId },
		include: { stepChanges: true },
	});

	if (!existing) {
		return NextResponse.json(
			{ error: "Application not found" },
			{ status: 404 },
		);
	}

	const changes = parseApplicationChanges(await readBody(request));
	if (!changes.ok) {
		return NextResponse.json({ error: changes.error }, { status: 400 });
	}

	const after = { ...existing, ...changes.data };
	const history = planStepChanges(existing, after, existing.stepChanges);
	const updated = await prisma.application.update({
		where: { id: existing.id },
		data: {
			...changes.data,
			finalStatus: computeFinalStatus(after),
			// Saved together with the change itself, or not at all.
			stepChanges: {
				deleteMany: { id: { in: history.removeIds } },
				create: history.add,
			},
		},
	});

	return NextResponse.json(toApplicationRecord(updated));
}

export async function DELETE(
	_: NextRequest,
	{ params }: { params: { id: string } },
) {
	const userId = await getCurrentUserId();
	if (!userId) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const existing = await prisma.application.findFirst({
		where: { id: params.id, userId },
		select: { id: true },
	});
	if (!existing) {
		return NextResponse.json(
			{ error: "Application not found" },
			{ status: 404 },
		);
	}

	await prisma.application.delete({ where: { id: existing.id } });
	return NextResponse.json({ success: true });
}
