// A version 1 export file for one profile. Its own module with type-only imports, so the tracker
// exports one profile without loading Zod (data delivery plan, Task 6b). transfer.ts re-exports it.
import { localDayKey } from "./days"
import type { ExportFileV1, Profile, ProgressRecord } from "./schema"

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
	// The day on the player's clock, not in UTC, so an export made at 00:30 carries the day it was made.
	return { filename: `rookdex-${slug}-${localDayKey(now)}.json`, file }
}
