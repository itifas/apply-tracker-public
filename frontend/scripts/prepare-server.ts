// Runs before the server version starts (backend/docker/container-start.sh).
// Checks the settings first, without touching the database, then applies the
// migrations. Any problem stops the start with exit code 1.
import { spawnSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";
import {
	getNewPasswordProblem,
	isMigrationPasswordHash,
} from "../lib/auth/password";
import { getAuthSecretProblem } from "../lib/auth/secret";

// `prisma db push`, which older versions fell back to, creates the tables of
// these migrations without recording them. Don't add later migrations here:
// `migrate deploy` has to run those.
const ADD_USERS_MIGRATION = "202605250001_add_auth_users";
const DB_PUSH_MIGRATIONS = [
	"202603110001_init",
	ADD_USERS_MIGRATION,
	"202605250002_replace_placeholder_password_hash",
];

// The tables those migrations lead to. The current schema can have more.
const DB_PUSH_SCHEMA = "prisma/db-push.prisma";

class StartError extends Error {}

const AFTER_EDIT =
	"After changing backend/config/.env, run: docker compose up -d";

function runPrisma(...args: string[]) {
	return spawnSync("npx", ["prisma", ...args], { stdio: "inherit" }).status;
}

async function readDatabase() {
	const prisma = new PrismaClient({ log: [] });
	try {
		const tableExists = async (name: string) => {
			const [row] = await prisma.$queryRaw<{ found: boolean }[]>`
				SELECT to_regclass(${`"${name}"`}) IS NOT NULL AS found`;
			return row.found;
		};

		const hasUserTable = await tableExists("User");
		const users = hasUserTable
			? await prisma.$queryRaw<{ passwordHash: string }[]>`
				SELECT "passwordHash" FROM "User"`
			: [];
		const history = (await tableExists("_prisma_migrations"))
			? await prisma.$queryRaw<{ name: string; applied: boolean }[]>`
				SELECT migration_name AS name, finished_at IS NOT NULL AS applied
				FROM "_prisma_migrations" WHERE rolled_back_at IS NULL`
			: [];
		const applied = history.filter((row) => row.applied).map((row) => row.name);

		return {
			// The seed only creates an account when nobody has one yet.
			needsFirstUser: users.every((user) =>
				isMigrationPasswordHash(user.passwordHash),
			),
			applied,
			// Tables that exist although the migration creating them isn't
			// recorded: either nothing is, or recording them was interrupted.
			// After a failed migration, `migrate deploy` must report it instead.
			hasUnrecordedTables:
				history.every((row) => row.applied) &&
				(applied.length === 0
					? await tableExists("Application")
					: hasUserTable && !applied.includes(ADD_USERS_MIGRATION)),
		};
	} catch (error) {
		throw new StartError(
			"The database can't be read. Check DATABASE_URL and that the database is running.\n" +
				(error instanceof Error ? error.message.trim() : error),
		);
	} finally {
		await prisma.$disconnect();
	}
}

/** Records the first migrations as applied, but only if the tables already match. */
function adoptExistingTables(applied: string[]) {
	console.log(
		"The tables exist but have no complete migration history. Comparing them with the expected schema...",
	);
	const status = runPrisma(
		"migrate",
		"diff",
		"--from-schema-datasource",
		"prisma/schema.prisma",
		"--to-schema-datamodel",
		DB_PUSH_SCHEMA,
		"--exit-code",
	);
	if (status !== 0) {
		throw new StartError(
			"The existing tables have no complete migration history and don't match this version, so they were left alone.\n" +
				'Back up the database, then see "Tables without migration history" in backend/README.md.',
		);
	}

	for (const migration of DB_PUSH_MIGRATIONS) {
		if (applied.includes(migration)) {
			continue;
		}
		if (runPrisma("migrate", "resolve", "--applied", migration) !== 0) {
			throw new StartError(`Migration ${migration} could not be recorded.`);
		}
	}
}

async function main() {
	const secretProblem = getAuthSecretProblem(process.env.AUTH_SECRET);
	if (secretProblem) {
		throw new StartError(
			`${secretProblem}\n` +
				"It signs the login cookies: without your own secret, anyone could sign in as you.\n" +
				"Set AUTH_SECRET in backend/config/.env. This prints a new one:\n" +
				`  openssl rand -base64 48\n${AFTER_EDIT}`,
		);
	}

	const { needsFirstUser, applied, hasUnrecordedTables } = await readDatabase();

	const passwordProblem =
		needsFirstUser &&
		getNewPasswordProblem("SEED_PASSWORD", process.env.SEED_PASSWORD);
	if (passwordProblem) {
		throw new StartError(
			`${passwordProblem}\n` +
				"The database has no account yet, and the first one needs a password.\n" +
				`Set your own SEED_PASSWORD in backend/config/.env. ${AFTER_EDIT}`,
		);
	}

	if (hasUnrecordedTables) {
		adoptExistingTables(applied);
	}

	console.log("Applying migrations...");
	if (runPrisma("migrate", "deploy") !== 0) {
		throw new StartError(
			"A database migration failed, see the error above. Nothing else was tried, to protect your data.\n" +
				'Back up the database, then see "If a migration fails" in backend/README.md.',
		);
	}
}

main().catch((error) => {
	const message = error instanceof StartError ? error.message : error;
	console.error("\n=== Apply Tracker did not start ===");
	console.error(message, "\n");
	process.exitCode = 1;
});
