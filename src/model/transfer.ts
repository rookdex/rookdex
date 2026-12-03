// Export file build and import validation. A file carries profile names, editions and records only.
// Version 1 holds one profile (Tracker's profile menu); versions 2 and 3 hold every profile
// (Settings). Version 3 adds each profile's edition.
import { localDayKey } from "./days"
import { type Edition, isEdition } from "./edition"
import { MAX_IMPORT_BYTES } from "./limits"
import { activeProfiles, listProfiles, newProfile } from "./profiles"
import { listRecords, mergeInto } from "./progress"
import {
	type BackupFile,
	type ExportFile,
	exportFileSchema,
	MAX_BACKUP_PROFILES,
	MAX_RECORDS,
	type Profile,
	type ProgressRecord,
	recordCount,
} from "./schema"
import { request, type Store } from "./store"

export { buildExport } from "./exportFile"
export { MAX_IMPORT_BYTES } from "./limits"
/** The newest file version this build reads. A higher one comes from a newer Rookdex. */
export const EXPORT_VERSION = 3

export type ImportError = "too-large" | "not-json" | "not-export" | "newer-version" | "too-many"
export type ParseResult = { ok: true; file: ExportFile } | { ok: false; error: ImportError }

/** One profile as a file holds it: the name, its edition when chosen, and the records. Never the
 *  device's profile id. */
export interface BackupEntry {
	name: string
	edition?: Edition
	records: ProgressRecord[]
}

/** What one profile got from an import: `count` records came in, `created` if it is new. */
export interface ImportResult {
	profileId: string
	name: string
	count: number
	created: boolean
}

export function buildBackup(
	profiles: BackupEntry[],
	now: Date
): { filename: string; file: BackupFile } {
	const file: BackupFile = {
		version: 3,
		exported_at: now.toISOString(),
		// An unset edition leaves no key in the file.
		profiles: profiles.map(({ name, edition, records }) =>
			edition ? { name, edition, records } : { name, records }
		),
	}
	// The day on the player's clock, not in UTC, so a backup made at 00:30 carries the day it was made.
	return { filename: `rookdex-backup-${localDayKey(now)}.json`, file }
}

/** Every active profile with its records, oldest first. Undefined when there is none yet. */
export async function collectBackup(
	store: Store,
	now: Date
): Promise<{ filename: string; file: BackupFile } | undefined> {
	const profiles = activeProfiles(await listProfiles(store))
	if (profiles.length === 0) return undefined
	const entries: BackupEntry[] = []
	for (const profile of profiles) {
		entries.push({
			name: profile.name,
			// A value this build does not know is never written: the file would not parse.
			edition: isEdition(profile.edition) ? profile.edition : undefined,
			records: await listRecords(store, profile.id),
		})
	}
	return buildBackup(entries, now)
}

/** A file's profiles as entries: one for version 1, all of them for versions 2 and 3. */
export function backupEntries(file: ExportFile): BackupEntry[] {
	return file.version === 1 ? [{ name: file.profile_name, records: file.records }] : file.profiles
}

const isObject = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null

const listOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])

/** Checked before the schema so the player hears why, not only that the file is wrong. */
function tooMany(data: Record<string, unknown>): boolean {
	if (data.version === 1) return listOf(data.records).length > MAX_RECORDS
	if (data.version !== 2 && data.version !== 3) return false
	const profiles = listOf(data.profiles)
	if (profiles.length > MAX_BACKUP_PROFILES) return true
	return (
		recordCount(profiles.map((p) => ({ records: listOf(isObject(p) && p.records) }))) > MAX_RECORDS
	)
}

/** `bytes` is the file size checked before reading; it defaults to the text length. */
export function parseImport(text: string, bytes = text.length): ParseResult {
	if (bytes > MAX_IMPORT_BYTES) return { ok: false, error: "too-large" }
	let data: unknown
	try {
		data = JSON.parse(text)
	} catch {
		return { ok: false, error: "not-json" }
	}
	if (isObject(data)) {
		const { version } = data
		if (typeof version === "number" && Number.isInteger(version) && version > EXPORT_VERSION) {
			return { ok: false, error: "newer-version" }
		}
		if (tooMany(data)) return { ok: false, error: "too-many" }
	}
	const parsed = exportFileSchema.safeParse(data)
	return parsed.success ? { ok: true, file: parsed.data } : { ok: false, error: "not-export" }
}

/** Merges `records` into the profile's in one transaction, newest wins. */
export function importRecords(
	store: Store,
	profileId: string,
	records: ProgressRecord[],
	now: Date
): Promise<{ records: ProgressRecord[]; count: number }> {
	return store.transaction(["progress"], "readwrite", (tx) =>
		mergeInto(tx.objectStore("progress"), profileId, records, now)
	)
}

/** The profile and its records in one transaction: a failed write leaves no empty profile. */
export async function importAsNewProfile(
	store: Store,
	name: string,
	records: ProgressRecord[],
	now: Date,
	newId?: () => string
): Promise<{ profile: Profile; count: number }> {
	const profile = newProfile(name, now, newId)
	return store.transaction(["profiles", "progress"], "readwrite", async (tx) => {
		await request(tx.objectStore("profiles").put(profile))
		const { count } = await mergeInto(tx.objectStore("progress"), profile.id, records, now)
		return { profile, count }
	})
}

/**
 * Restores every entry in one transaction, so a failure writes nothing. An entry merges into the
 * active profile with the same name; when names repeat, the n-th entry pairs with the n-th
 * profile (oldest first). Every exact spelling pairs first, then the entries left over pair by any
 * capitalization ("dad" finds "Dad"), so an earlier "dad" never takes the profile a later "Dad"
 * names. An entry without a partner becomes a new profile, in the file's order. A result carries
 * the device's spelling of the name.
 */
export function restoreBackup(
	store: Store,
	entries: BackupEntry[],
	now: Date,
	newId?: () => string
): Promise<ImportResult[]> {
	return store.transaction(["profiles", "progress"], "readwrite", async (tx) => {
		const profiles = tx.objectStore("profiles")
		const progress = tx.objectStore("progress")
		const free = activeProfiles(await request<Profile[]>(profiles.getAll()))
		const names = entries.map((entry) => entry.name.trim())
		const partners: (Profile | undefined)[] = names.map(() => undefined)
		const pair = (same: (a: string, b: string) => boolean) => {
			names.forEach((name, i) => {
				if (partners[i]) return
				const index = free.findIndex((p) => same(p.name, name))
				if (index >= 0) partners[i] = free.splice(index, 1)[0]
			})
		}
		pair((a, b) => a === b)
		pair((a, b) => a.toLowerCase() === b.toLowerCase())
		const results: ImportResult[] = []
		let created = 0
		for (const [i, entry] of entries.entries()) {
			let profile = partners[i]
			// Restore means "make it like the file": its edition wins, a missing one changes nothing.
			if (profile && entry.edition && entry.edition !== profile.edition) {
				profile = { ...profile, edition: entry.edition }
				await request(profiles.put(profile))
			} else if (!profile) {
				// A millisecond apart, so the new profiles sort in the file's order.
				profile = newProfile(names[i], new Date(now.getTime() + created++), newId)
				if (entry.edition) profile.edition = entry.edition
				await request(profiles.put(profile))
			}
			const { count } = await mergeInto(progress, profile.id, entry.records, now)
			results.push({ profileId: profile.id, name: profile.name, count, created: !partners[i] })
		}
		return results
	})
}
