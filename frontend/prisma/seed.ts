// Creates the first account and sample applications in an empty database.
// It never deletes or overwrites anything: once an account exists it does
// nothing, on container start and when run by hand (`npm run prisma:seed`).
import { Prisma, PrismaClient, ReminderType } from "@prisma/client";
import { subDays } from "date-fns";
import {
	getNewPasswordProblem,
	hashPassword,
	hasOldDefaultPassword,
	isMigrationPasswordHash,
} from "../lib/auth/password";
import { computeFinalStatus } from "../lib/status/status";
import { getSampleApplications } from "../lib/sample-data";

const prisma = new PrismaClient();

async function createSampleData(tx: Prisma.TransactionClient, userId: string) {
	for (const appInput of getSampleApplications()) {
		const finalStatus = computeFinalStatus({
			step1Status: appInput.step1Status,
			step2Status: appInput.step2Status,
			step3Status: appInput.step3Status,
			dateApplied: appInput.dateApplied,
		});

		const created = await tx.application.create({
			data: {
				...appInput,
				userId,
				finalStatus,
				nextFollowUp: subDays(new Date(), -3),
			},
		});

		await tx.reminder.createMany({
			data: [
				{
					applicationId: created.id,
					reminderDate: subDays(appInput.dateApplied, -3),
					reminderType: ReminderType.FollowUp3Days,
					completed: false,
				},
				{
					applicationId: created.id,
					reminderDate: subDays(appInput.dateApplied, -7),
					reminderType: ReminderType.FollowUp7Days,
					completed: false,
				},
			],
		});
	}

	await tx.calendarConnection.create({
		data: {
			provider: "ICS",
			syncEnabled: true,
		},
	});

	await tx.emailConnection.createMany({
		data: [
			{ provider: "Gmail", accountEmail: "you@example.com", syncEnabled: false },
			{
				provider: "Outlook",
				accountEmail: "you@example.com",
				syncEnabled: false,
			},
		],
	});
}

async function seed(tx: Prisma.TransactionClient) {
	// Two seeds at the same time would both see an empty database.
	await tx.$executeRaw`SELECT pg_advisory_xact_lock(202605250002)`;

	const users = await tx.user.findMany({
		select: { id: true, username: true, passwordHash: true },
	});

	// The migrations add the account "it" themselves, with no usable password.
	// On its own it doesn't count as a user: the seed takes it over.
	const isUnclaimed =
		users.length === 1 && isMigrationPasswordHash(users[0].passwordHash);
	if (users.length > 0 && !isUnclaimed) {
		console.log(
			`Seeding skipped: the database already has ${users.length} user(s). Nothing was changed.`,
		);
		return users;
	}

	const problem = getNewPasswordProblem(
		"SEED_PASSWORD",
		process.env.SEED_PASSWORD,
	);
	if (problem) {
		throw new Error(
			`${problem} Set your own in backend/config/.env to create the first account.`,
		);
	}

	const data = {
		username: process.env.SEED_USERNAME?.trim().toLowerCase() || "it",
		email: process.env.SEED_EMAIL?.trim().toLowerCase() || null,
		fullName: process.env.SEED_FULL_NAME ?? "IT",
		passwordHash: await hashPassword(process.env.SEED_PASSWORD as string),
	};
	const user = isUnclaimed
		? await tx.user.update({ where: { id: users[0].id }, data })
		: await tx.user.create({ data });

	const existingRows =
		(await tx.application.count()) +
		(await tx.calendarConnection.count()) +
		(await tx.emailConnection.count());
	if (existingRows > 0) {
		console.log(
			`Created the account "${user.username}" for the data already in the database. No sample data was added.`,
		);
		return [];
	}

	await createSampleData(tx, user.id);
	console.log(
		`Seeded the empty database: account "${user.username}" and sample applications.`,
	);
	return [];
}

async function main() {
	// All or nothing, so a failed first start can simply be tried again.
	const existingUsers = await prisma.$transaction(seed, {
		maxWait: 10_000,
		timeout: 60_000,
	});

	for (const user of existingUsers) {
		if (
			!isMigrationPasswordHash(user.passwordHash) &&
			(await hasOldDefaultPassword(user.passwordHash))
		) {
			console.warn(
				`WARNING: "${user.username}" still has the old default password, which is public. ` +
					'Change it now: see "Change a password" in backend/README.md.',
			);
		}
	}
}

main()
	.catch((error) => {
		console.error(
			`Seeding failed, nothing was saved: ${error instanceof Error ? error.message : error}`,
		);
		process.exitCode = 1;
	})
	.finally(() => prisma.$disconnect());
