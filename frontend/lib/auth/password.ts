import bcrypt from "bcryptjs";

const SALT_ROUNDS = 12;

// The password that older versions seeded by default. It is public.
const OLD_DEFAULT_PASSWORD = "change-me-now";

// Values that the migrations 202605250001 and 202605250002 give the account
// "it" on a new database. The second one is a hash of OLD_DEFAULT_PASSWORD.
const MIGRATION_PASSWORD_HASHES = [
	"pending-seed-password",
	"$2b$12$USBldblv81FOsasq0XcTP.4oNuaD0.OUilkLwKoXJ8tmWFk4qtbo.",
];

/** True for an account that only the migrations created: nobody has set its password yet. */
export function isMigrationPasswordHash(passwordHash: string) {
	return MIGRATION_PASSWORD_HASHES.includes(passwordHash);
}

/** Returns why a new password can't be used, or null when it is fine. */
export function getNewPasswordProblem(
	variable: string,
	password: string | undefined,
) {
	const value = password?.trim() ?? "";
	if (!value) {
		return `${variable} is missing or empty.`;
	}
	if (value.toLowerCase().includes(OLD_DEFAULT_PASSWORD)) {
		return `${variable} is still the old default password, which is public.`;
	}
	return null;
}

export async function hasOldDefaultPassword(passwordHash: string) {
	return bcrypt.compare(OLD_DEFAULT_PASSWORD, passwordHash);
}

export async function hashPassword(password: string) {
	return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password: string, passwordHash: string) {
	if (isMigrationPasswordHash(passwordHash)) {
		return false;
	}
	return bcrypt.compare(password, passwordHash);
}
