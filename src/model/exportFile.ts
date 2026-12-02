// A version 1 export file for one profile. Its own module with type-only imports, so the tracker
// exports synchronously without loading Zod (data delivery plan, Task 6b). transfer.ts re-exports it.
import type { ExportFileV1, Profile, ProgressRecord } from "./schema"

/** The day in an export or backup file name: the date on the player's clock, not in UTC, so a
 *  backup made at 00:30 carries the day it was made. */
export function exportDay(now: Date): string {
	const pad = (n: number) => String(n).padStart(2, "0")
	return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export function buildExport(
	profile: Profile,
	records: ProgressRecord[],
	now: Date
): { filename: string; file: ExportFileV1 } {
	const file: ExportFileV1 = {
		version: 1,
		exported_at: now.toISOString(),
		profile_name: profile.name,
		records,
	}
	const slug =
		profile.name
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, "-")
			.replace(/^-|-$/g, "") || "profile"
	return { filename: `rookdex-${slug}-${exportDay(now)}.json`, file }
}
