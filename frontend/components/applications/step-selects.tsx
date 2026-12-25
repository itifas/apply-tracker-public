"use client";

import { StepStatus } from "@prisma/client";
import { useToast } from "@/components/feedback/toast";
import { field } from "@/components/ui/styles";
import { STEPS } from "@/lib/labels";
import { errorText, send } from "@/lib/send";
import type { ApplicationRecord } from "@/types/application";

/** Saves one step as soon as it is chosen. */
export function useSaveStep(onSaved: () => void) {
	const toast = useToast();
	return async (
		id: string,
		key: (typeof STEPS)[number]["key"],
		value: StepStatus,
	) => {
		try {
			await send("PUT", `/api/applications/${id}`, { [key]: value });
		} catch (reason) {
			toast.error("The step wasn't saved", { description: errorText(reason) });
		}
		onSaved();
	};
}

export function StepSelect({
	application,
	step,
	onChange,
}: {
	application: ApplicationRecord;
	step: (typeof STEPS)[number];
	onChange: ReturnType<typeof useSaveStep>;
}) {
	return (
		<select
			aria-label={`${step.label} status for ${application.company}`}
			value={application[step.key]}
			onChange={(event) =>
				onChange(application.id, step.key, event.target.value as StepStatus)
			}
			className={`${field} !px-1.5`}
		>
			{Object.values(StepStatus).map((value) => (
				<option key={value}>{value}</option>
			))}
		</select>
	);
}
