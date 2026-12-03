import { useEffect, useRef, useState } from "react"
import { SETTLE_MS } from "../../model/search"

export { SETTLE_MS }

export interface LiveStatus {
	message: string
	/** Writes now; anything pending is dropped. */
	say(text: string): void
	/** Writes after SETTLE_MS, replacing anything pending. */
	sayLater(text: string): void
	cancel(): void
	/**
	 * Writes once the line has been quiet for SETTLE_MS, so it never cuts off or replaces another
	 * message: every write, a pending `sayLater` and an open `hold` push it back.
	 */
	sayWhenQuiet(text: string): void
	/** Drops a text still waiting for quiet. */
	dropQueued(): void
	/** Marks a write in flight (a tick, an import) until the returned release is called. */
	hold(): () => void
}

/** The text of the tracker's one polite status region. The last event wins. */
export function useLiveStatus(): LiveStatus {
	const [message, setMessage] = useState("")
	const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
	const queued = useRef<string | null>(null)
	const quiet = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
	const holds = useRef(0)

	useEffect(
		() => () => {
			clearTimeout(timer.current)
			clearTimeout(quiet.current)
		},
		[]
	)

	function cancel() {
		clearTimeout(timer.current)
		timer.current = undefined
	}

	// (Re)starts the quiet wait for a queued text. A pending write or a hold re-arms it when it ends.
	function armQuiet() {
		clearTimeout(quiet.current)
		quiet.current = undefined
		if (queued.current === null) return
		quiet.current = setTimeout(() => {
			quiet.current = undefined
			if (queued.current === null || timer.current !== undefined || holds.current > 0) return
			setMessage(queued.current)
			queued.current = null
		}, SETTLE_MS)
	}

	function write(text: string) {
		setMessage(text)
		armQuiet()
	}

	return {
		message,
		say(text) {
			cancel()
			write(text)
		},
		sayLater(text) {
			cancel()
			timer.current = setTimeout(() => {
				timer.current = undefined
				write(text)
			}, SETTLE_MS)
		},
		cancel() {
			const pending = timer.current !== undefined
			cancel()
			// A queued text that waited on the dropped write must not wait forever.
			if (pending) armQuiet()
		},
		sayWhenQuiet(text) {
			queued.current = text
			armQuiet()
		},
		dropQueued() {
			queued.current = null
			armQuiet()
		},
		hold() {
			holds.current += 1
			let released = false
			return () => {
				if (released) return
				released = true
				holds.current -= 1
				armQuiet()
			}
		},
	}
}
