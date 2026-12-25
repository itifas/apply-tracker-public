import { StepStatus } from "@prisma/client";
import { field, fieldLabel } from "@/components/ui/styles";
import { STEPS } from "@/lib/labels";
import { dayKey } from "@/lib/utils/date";
import type { ApplicationRecord } from "@/types/application";

const TEXT_FIELDS = [
	{ name: "company", label: "Company", required: true },
	{ name: "roleTitle", label: "Role", required: true },
	{ name: "location", label: "Location" },
	{ name: "applicationLink", label: "Link to the job", inputMode: "url" },
	{ name: "salary", label: "Salary" },
	{ name: "source", label: "Where you found it" },
	{ name: "contactPerson", label: "Contact person" },
	{ name: "contactInfo", label: "Contact email or phone" },
] as const;

const LONG_FIELDS = [
	{ name: "notes", label: "Notes" },
	{ name: "interviewNotes", label: "Interview notes" },
	{
		name: "jobDescription",
		label: "Job description",
		help: "Paste the text here: the posting is often gone by the time you're invited.",
	},
] as const;

/** Today in the person's own time zone, as a date input wants it. */
export function todayInput(now = new Date()) {
	const pad = (value: number) => String(value).padStart(2, "0");
	return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

// The fields of an application, for the add page and the edit dialog. Read them
// with new FormData(form).
export function ApplicationFields({
	application,
}: {
	application?: ApplicationRecord;
}) {
	return (
		<div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
			{TEXT_FIELDS.map((item) => (
				<label key={item.name} className="block">
					<span className={fieldLabel}>
						{item.label}
						{"required" in item && (
							<span className="font-normal text-textSoft"> (required)</span>
						)}
					</span>
					<input
						name={item.name}
						defaultValue={application?.[item.name] ?? ""}
						required={"required" in item}
						inputMode={"inputMode" in item ? item.inputMode : undefined}
						autoComplete="off"
						data-initial-focus={item.name === "company" ? true : undefined}
						className={field}
					/>
				</label>
			))}
			<label className="block">
				<span className={fieldLabel}>
					Date applied
					<span className="font-normal text-textSoft"> (required)</span>
				</span>
				<input
					name="dateApplied"
					type="date"
					required
					defaultValue={application ? dayKey(application.dateApplied) : todayInput()}
					className={field}
				/>
			</label>
			{!application && (
				<label className="block">
					<span className={fieldLabel}>Follow up on</span>
					<input name="nextFollowUp" type="date" className={field} />
				</label>
			)}
			<fieldset className="md:col-span-2">
				<legend className="sr-only">Interview steps</legend>
				<div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-3">
					{STEPS.map((step) => (
						<label key={step.key} className="block">
							<span className={fieldLabel}>{step.label}</span>
							<select
								name={step.key}
								defaultValue={application?.[step.key] ?? StepStatus.Pending}
								className={field}
							>
								{Object.values(StepStatus).map((value) => (
									<option key={value}>{value}</option>
								))}
							</select>
						</label>
					))}
				</div>
			</fieldset>
			{LONG_FIELDS.map((item) => (
				<label key={item.name} className="block md:col-span-2">
					<span className={fieldLabel}>{item.label}</span>
					{"help" in item && (
						<span
							id={`${item.name}-help`}
							className="-mt-1 mb-1.5 block text-sm text-textSoft"
						>
							{item.help}
						</span>
					)}
					<textarea
						name={item.name}
						rows={4}
						defaultValue={application?.[item.name] ?? ""}
						className={field}
					/>
				</label>
			))}
		</div>
	);
}
