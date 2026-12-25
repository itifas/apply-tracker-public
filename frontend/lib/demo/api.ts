import type { Application, Reminder } from "@prisma/client";
import {
	isReminderType,
	parseApplicationChanges,
	parseDate,
	parseNewApplication,
} from "@/lib/application-input";
import { planCSVImport } from "@/lib/csv-import";
import { completion, missingFollowUps } from "@/lib/follow-ups";
import {
	toApplicationDetails,
	toApplicationRecord,
	toReminderRecord,
} from "@/lib/mappers";
import { buildApplicationsCSV, buildDashboardSummary } from "@/lib/reports";
import { withCurrentStatus } from "@/lib/status/status";
import {
	backupFileName,
	buildBackup,
	parseBackup,
	toTrackerData,
} from "@/lib/backup";
import { planStepChanges } from "@/lib/step-history";
import { buildReminderICS } from "@/services/calendar/ics";
import { calendarIntegrationStubs } from "@/services/calendar/ics";
import { emailIntegrationStubs } from "@/services/email/provider";
import {
	createId,
	DEMO_USER,
	DEMO_USER_ID,
	loadDB,
	saveDB,
	StorageFullError,
	type DemoDB,
} from "./store";

// In-browser stand-in for the Next.js API routes, used by the static demo.
// Responses mirror the shapes returned by app/api/**/route.ts.

type Body = Record<string, unknown>;

function json(data: unknown, status = 200) {
	return new Response(JSON.stringify(data), {
		status,
		headers: { "Content-Type": "application/json" },
	});
}

function notFound(what: string) {
	return json({ error: `${what} not found` }, 404);
}

function file(content: string, type: string, filename: string) {
	return new Response(content, {
		status: 200,
		headers: {
			"Content-Type": type,
			"Content-Disposition": `attachment; filename=${filename}`,
		},
	});
}

function byDate<T>(get: (item: T) => Date, direction: "asc" | "desc" = "asc") {
	const sign = direction === "asc" ? 1 : -1;
	return (a: T, b: T) => sign * (get(a).getTime() - get(b).getTime());
}

function remindersWithApp(db: DemoDB, reminders: Reminder[]) {
	const apps = new Map(db.applications.map((app) => [app.id, app]));
	return reminders.flatMap((reminder) => {
		const application = apps.get(reminder.applicationId);
		return application ? [{ ...reminder, application }] : [];
	});
}

function listApplications(db: DemoDB, params: URLSearchParams) {
	const query = (params.get("q") ?? "").toLowerCase();
	const status = params.get("status") ?? "all";
	const sortBy = params.get("sortBy") ?? "dateApplied";
	const direction = params.get("sortDirection") === "asc" ? 1 : -1;

	const matches = db.applications.filter((app) => {
		if (status !== "all" && app.finalStatus !== status) {
			return false;
		}
		if (!query) {
			return true;
		}
		return [app.company, app.roleTitle, app.location, app.source].some(
			(value) => value?.toLowerCase().includes(query),
		);
	});

	const key = (
		["company", "roleTitle", "createdAt", "dateApplied"].includes(sortBy)
			? sortBy
			: "dateApplied"
	) as "company" | "roleTitle" | "createdAt" | "dateApplied";

	matches.sort((a, b) => {
		const left = a[key];
		const right = b[key];
		const result =
			left instanceof Date && right instanceof Date
				? left.getTime() - right.getTime()
				: String(left).localeCompare(String(right));
		return direction * result;
	});

	return json(matches.map(toApplicationRecord));
}

function createApplication(db: DemoDB, body: Body) {
	const input = parseNewApplication(body);
	if (!input.ok) {
		return json({ error: input.error }, 400);
	}

	const now = new Date();
	const application = withCurrentStatus({
		...input.data,
		id: createId(),
		userId: DEMO_USER_ID,
		createdAt: now,
		updatedAt: now,
	});

	db.applications.push(application);
	saveDB(db);
	return json(toApplicationRecord(application), 201);
}

function updateApplication(db: DemoDB, id: string, body: Body) {
	const index = db.applications.findIndex((app) => app.id === id);
	if (index === -1) {
		return notFound("Application");
	}
	const changes = parseApplicationChanges(body);
	if (!changes.ok) {
		return json({ error: changes.error }, 400);
	}

	const before = db.applications[index];
	const now = new Date();
	const after = withCurrentStatus({
		...before,
		...changes.data,
		updatedAt: now,
	});
	const history = planStepChanges(
		before,
		after,
		db.stepChanges.filter((change) => change.applicationId === id),
		now,
	);
	db.applications[index] = after;
	db.stepChanges = [
		...db.stepChanges.filter((change) => !history.removeIds.includes(change.id)),
		...history.add.map((change) => ({
			...change,
			id: createId(),
			applicationId: id,
		})),
	];
	saveDB(db);
	return json(toApplicationRecord(after));
}

function deleteApplication(db: DemoDB, id: string) {
	if (!db.applications.some((app) => app.id === id)) {
		return notFound("Application");
	}
	db.applications = db.applications.filter((app) => app.id !== id);
	db.reminders = db.reminders.filter((r) => r.applicationId !== id);
	db.stepChanges = db.stepChanges.filter((c) => c.applicationId !== id);
	saveDB(db);
	return json({ success: true });
}

function listReminders(db: DemoDB) {
	const sorted = [...db.reminders].sort(byDate((r) => r.reminderDate));
	return json(
		remindersWithApp(db, sorted).map(({ application, ...reminder }) => ({
			...toReminderRecord(reminder),
			company: application.company,
			roleTitle: application.roleTitle,
		})),
	);
}

function createReminder(db: DemoDB, body: Body) {
	if (!db.applications.some((app) => app.id === body.applicationId)) {
		return notFound("Application");
	}
	const reminderDate = parseDate(body.reminderDate);
	if (!reminderDate || !isReminderType(body.reminderType)) {
		return json({ error: "Please provide a valid date and type." }, 400);
	}

	const reminder: Reminder = {
		id: createId(),
		applicationId: String(body.applicationId),
		reminderDate,
		reminderType: body.reminderType,
		completed: false,
		completedAt: null,
		createdAt: new Date(),
	};
	db.reminders.push(reminder);
	saveDB(db);
	return json(toReminderRecord(reminder), 201);
}

function addUsualFollowUps(db: DemoDB) {
	const missing = missingFollowUps(db.applications, db.reminders);
	const createdAt = new Date();
	db.reminders.push(...missing.map((item) => ({ ...item, createdAt })));
	saveDB(db);
	return json({ created: missing.length });
}

function updateReminder(db: DemoDB, id: string, body: Body, complete: boolean) {
	const reminder = db.reminders.find((r) => r.id === id);
	const application = db.applications.find(
		(app) => app.id === reminder?.applicationId,
	);
	if (!reminder || !application) {
		return notFound("Reminder");
	}

	if (complete) {
		Object.assign(
			reminder,
			completion(
				reminder,
				body.completed === undefined || Boolean(body.completed),
			),
		);
		saveDB(db);
		return json({ id: reminder.id, completed: reminder.completed });
	}

	if (body.reminderDate) {
		const date = parseDate(body.reminderDate);
		if (!date) {
			return json({ error: "Please provide a valid reminder date." }, 400);
		}
		reminder.reminderDate = date;
	}
	if (isReminderType(body.reminderType)) {
		reminder.reminderType = body.reminderType;
	}
	if (body.completed !== undefined) {
		Object.assign(reminder, completion(reminder, Boolean(body.completed)));
	}
	saveDB(db);
	return json({
		...toReminderRecord(reminder),
		company: application.company,
		roleTitle: application.roleTitle,
	});
}

function importCSV(db: DemoDB, body: Body) {
	const plan = planCSVImport(String(body.csvData ?? ""), db.applications);
	if (!plan.ok) {
		return json({ error: plan.error }, 413);
	}

	const now = new Date();
	for (const { application } of plan.applications) {
		db.applications.push(
			withCurrentStatus({
				...application,
				id: createId(),
				userId: DEMO_USER_ID,
				finalStatus: "Applied",
				createdAt: now,
				updatedAt: now,
			}),
		);
		plan.summary.created += 1;
	}

	saveDB(db);
	return json(plan.summary);
}

// Settings > Delete all data. Leaves an empty tracker; the demo banner's
// "Reset sample data" brings the samples back.
function deleteAllData(db: DemoDB, body: Body) {
	if (body.confirm !== "DELETE") {
		return json({ error: "Type DELETE to confirm." }, 400);
	}
	const deletedApplications = db.applications.length;
	const deletedReminders = db.reminders.length;
	db.applications = [];
	db.reminders = [];
	db.stepChanges = [];
	saveDB(db);
	return json({ deletedApplications, deletedReminders });
}

function dashboard(db: DemoDB) {
	const applications = [...db.applications].sort(byDate((a) => a.dateApplied));
	const upcoming = remindersWithApp(
		db,
		db.reminders
			.filter((r) => !r.completed)
			.sort(byDate((r) => r.reminderDate))
			.slice(0, 8),
	);
	return json(buildDashboardSummary(applications, upcoming));
}

// Settings > Back up / Restore, same file format as the server version.
function downloadBackup(db: DemoDB) {
	const applications = [...db.applications].sort(
		byDate((a) => a.dateApplied, "desc"),
	);
	return file(
		JSON.stringify(buildBackup({ ...db, applications }), null, 2),
		"application/json; charset=utf-8",
		backupFileName(),
	);
}

function restoreBackup(body: Body) {
	const plan = parseBackup(body);
	if (!plan.ok) {
		return json({ error: plan.error }, 400);
	}

	const data = toTrackerData(plan.applications, DEMO_USER_ID, createId);
	saveDB(data);
	return json({
		restoredApplications: data.applications.length,
		restoredReminders: data.reminders.length,
	});
}

export async function handleDemoRequest(
	method: string,
	path: string,
	params: URLSearchParams,
	body: Body,
): Promise<Response> {
	try {
		return await route(method, path, params, body);
	} catch (error) {
		if (error instanceof StorageFullError) {
			return json({ error: error.message }, 507);
		}
		throw error;
	}
}

async function route(
	method: string,
	path: string,
	params: URLSearchParams,
	body: Body,
): Promise<Response> {
	// Refresh derived statuses (e.g. Ghosted after 30 days) on every request.
	const db = loadDB();
	db.applications = db.applications.map(withCurrentStatus);

	const segments = path.replace(/^\/api\//, "").split("/").filter(Boolean);
	const [resource, id, action] = segments;
	const endpoint = `${method} ${resource}${id ? "/:id" : ""}${action ? `/${action}` : ""}`;

	switch (endpoint) {
		case "GET auth/:id":
			return id === "me" ? json({ user: DEMO_USER }) : notFound("Route");
		case "POST auth/:id":
			return json(id === "login" ? { user: DEMO_USER } : { success: true });

		case "GET applications":
			return listApplications(db, params);
		case "POST applications":
			return createApplication(db, body);
		case "GET applications/:id": {
			const app = db.applications.find((item) => item.id === id);
			return app
				? json(
						toApplicationDetails(app, {
							stepChanges: db.stepChanges.filter(
								(change) => change.applicationId === app.id,
							),
						}),
					)
				: notFound("Application");
		}
		case "PUT applications/:id":
			return updateApplication(db, id, body);
		case "DELETE applications/:id":
			return deleteApplication(db, id);

		case "GET reminders":
			return listReminders(db);
		case "POST reminders":
			return createReminder(db, body);
		case "PUT reminders":
			return addUsualFollowUps(db);
		case "PATCH reminders/:id":
			return updateReminder(db, id, body, false);
		case "PATCH reminders/:id/complete":
			return updateReminder(db, id, body, true);

		case "DELETE data":
			return deleteAllData(db, body);

		case "GET dashboard":
			return dashboard(db);
		case "POST import/:id":
			return importCSV(db, body);
		case "GET backup":
			return downloadBackup(db);
		case "POST backup":
			return restoreBackup(body);
		case "GET export/:id": {
			if (id === "csv") {
				const apps = [...db.applications].sort(
					byDate((a) => a.dateApplied, "desc"),
				);
				return file(
					buildApplicationsCSV(apps),
					"text/csv; charset=utf-8",
					"applications-export.csv",
				);
			}
			const reminders = remindersWithApp(
				db,
				db.reminders
					.filter((r) => !r.completed)
					.sort(byDate((r) => r.reminderDate)),
			);
			return file(
				buildReminderICS(reminders),
				"text/calendar; charset=utf-8",
				"apply-tracker-reminders.ics",
			);
		}
		case "GET integrations/:id":
			return json(
				id === "email"
					? {
							gmail: await emailIntegrationStubs.gmail.scanInbox(),
							outlook: await emailIntegrationStubs.outlook.scanInbox(),
						}
					: {
							google: await calendarIntegrationStubs.google.syncReminders(),
							outlook: await calendarIntegrationStubs.outlook.syncReminders(),
							ics: { connected: true },
						},
			);
		default:
			return json({ error: "Not available in the demo" }, 404);
	}
}
