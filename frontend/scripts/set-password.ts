// Sets the password of an existing account and changes nothing else.
// Usage: NEW_PASSWORD=... npm run user:set-password -- <username>
import { PrismaClient } from "@prisma/client";
import { getNewPasswordProblem, hashPassword } from "../lib/auth/password";

const prisma = new PrismaClient();

async function main() {
	const username = process.argv[2]?.trim().toLowerCase();
	if (!username) {
		throw new Error(
			"Usage: NEW_PASSWORD=... npm run user:set-password -- <username>",
		);
	}

	const password = process.env.NEW_PASSWORD;
	const problem = getNewPasswordProblem("NEW_PASSWORD", password);
	if (problem) {
		throw new Error(problem);
	}

	const { count } = await prisma.user.updateMany({
		where: { username },
		data: { passwordHash: await hashPassword(password as string) },
	});
	if (count === 0) {
		throw new Error(`There is no account with the username "${username}".`);
	}

	console.log(`Password changed for "${username}".`);
}

main()
	.catch((error) => {
		console.error(
			`Password not changed: ${error instanceof Error ? error.message : error}`,
		);
		process.exitCode = 1;
	})
	.finally(() => prisma.$disconnect());
