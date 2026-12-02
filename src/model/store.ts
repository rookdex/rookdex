// The one place that talks to IndexedDB. Promise wrappers over requests and transactions;
// no library. Learned here: a transaction stays alive only while requests from it are pending,
// so callbacks must await `request()` and nothing else.

export const DB_NAME = "rookdex"
export const DB_VERSION = 1
export type StoreName = "profiles" | "progress"

export function request<T>(req: IDBRequest<T>): Promise<T> {
	return new Promise((resolve, reject) => {
		req.onsuccess = () => resolve(req.result)
		req.onerror = () => reject(req.error)
	})
}

export interface Store {
	get<T>(name: StoreName, key: IDBValidKey): Promise<T | undefined>
	getAll<T>(name: StoreName, index?: string, query?: IDBValidKey): Promise<T[]>
	put(name: StoreName, value: unknown): Promise<void>
	delete(name: StoreName, key: IDBValidKey): Promise<void>
	transaction<T>(
		names: StoreName[],
		mode: IDBTransactionMode,
		fn: (tx: IDBTransaction) => Promise<T>
	): Promise<T>
	/**
	 * Called once, before the first readwrite transaction that follows registration. The tracker
	 * registers it after its own init writes, so the persistence request follows a player's write.
	 */
	onFirstWrite(callback: () => void): void
	/** Called after the connection closes because another tab deleted or upgraded the database. */
	onClosed(callback: () => void): void
	close(): void
}

/** Each step runs once, from the version the device has; the next DB_VERSION adds a step below. */
function upgrade(db: IDBDatabase, oldVersion: number): void {
	if (oldVersion < 1) {
		db.createObjectStore("profiles", { keyPath: "id" })
		const progress = db.createObjectStore("progress", { keyPath: ["profile_id", "item_id"] })
		progress.createIndex("profile_id", "profile_id")
	}
}

/**
 * Opens the database, creating or upgrading it. An upgrade that another open tab blocks rejects,
 * so the page shows its storage error instead of loading forever; every Rookdex tab closes its
 * connection on versionchange, so only a stuck tab gets here. `version` is a test seam.
 */
export function openStore(
	factory: IDBFactory,
	name = DB_NAME,
	version = DB_VERSION
): Promise<Store> {
	return new Promise((resolve, reject) => {
		let blocked = false
		const open = factory.open(name, version)
		open.onupgradeneeded = (event) => upgrade(open.result, event.oldVersion)
		open.onblocked = () => {
			blocked = true
			reject(new Error("Database upgrade blocked by another tab"))
		}
		open.onerror = () => reject(open.error)
		open.onsuccess = () => {
			// Unblocked after the page gave up: nothing uses this connection, so it must not hold
			// the database open against the next upgrade or delete.
			if (blocked) open.result.close()
			else resolve(wrap(open.result))
		}
	})
}

/**
 * Opens the database only as it already is, for pages that read but must never create it
 * (Settings). Any upgrade is aborted, so a device without the database keeps having none, even
 * when another tab deleted it a moment ago, and an older one is never migrated from here. An
 * aborted open rejects. It opens at DB_VERSION, so after a future version bump a Settings visit
 * fires versionchange on older tracker tabs before it aborts (revisit at the next bump).
 */
export function openExistingStore(
	factory: IDBFactory,
	name = DB_NAME,
	version = DB_VERSION
): Promise<Store> {
	return new Promise((resolve, reject) => {
		const open = factory.open(name, version)
		open.onupgradeneeded = () => open.transaction?.abort()
		open.onerror = () => reject(open.error)
		open.onsuccess = () => resolve(wrap(open.result))
	})
}

function wrap(db: IDBDatabase): Store {
	let firstWrite: (() => void) | undefined
	let written = false
	let closed: (() => void) | undefined

	// Another tab deleting or upgrading the database would otherwise block behind this connection.
	// After closing, the tracker hears about it and stops writing (spec §7.2).
	db.onversionchange = () => {
		db.close()
		closed?.()
	}

	function transaction<T>(
		names: StoreName[],
		mode: IDBTransactionMode,
		fn: (tx: IDBTransaction) => Promise<T>
	): Promise<T> {
		if (mode === "readwrite" && !written) {
			written = true
			firstWrite?.()
		}
		return new Promise<T>((resolve, reject) => {
			const tx = db.transaction(names, mode)
			let result: T
			tx.oncomplete = () => resolve(result)
			tx.onerror = () => reject(tx.error)
			tx.onabort = () => reject(tx.error ?? new Error("Transaction aborted"))
			fn(tx).then(
				(value) => {
					result = value
				},
				(error: unknown) => {
					reject(error)
					try {
						tx.abort()
					} catch {
						// Already finished; the rejection above is what the caller sees.
					}
				}
			)
		})
	}

	return {
		get: (name, key) =>
			transaction([name], "readonly", (tx) => request(tx.objectStore(name).get(key))),
		getAll: (name, index, query) =>
			transaction([name], "readonly", (tx) => {
				const os = tx.objectStore(name)
				return request(index ? os.index(index).getAll(query) : os.getAll(query))
			}),
		put: (name, value) =>
			transaction([name], "readwrite", async (tx) => {
				await request(tx.objectStore(name).put(value))
			}),
		delete: (name, key) =>
			transaction([name], "readwrite", async (tx) => {
				await request(tx.objectStore(name).delete(key))
			}),
		transaction,
		onFirstWrite: (callback) => {
			firstWrite = callback
			written = false
		},
		onClosed: (callback) => {
			closed = callback
		},
		close: () => db.close(),
	}
}
