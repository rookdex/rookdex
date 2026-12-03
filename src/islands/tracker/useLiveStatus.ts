import { isValidElement, type ReactNode, useEffect, useRef, useState } from "react"
import { SETTLE_MS } from "../../model/search"

export { SETTLE_MS }

export interface LiveStatus {
	message: ReactNode
	/** New on every write. Key the region's content on it: a message built from parts (a name in
	 * its own span or text node) is then new nodes, and a screen reader reads all of it, not only
	 * the part React would otherwise patch. */
	key: number
	/** Writes now; anything pending is dropped. */
	say(text: ReactNode): void
	/** Writes after SETTLE_MS, replacing anything pending. */
	sayLater(text: ReactNode): void
	cancel(): void
	/**
	 * Writes once the line has been quiet long enough to speak what it holds, so it never cuts off
	 * or replaces another message: every write, a pending `sayLater`, an open `hold` and `busy()`
	 * push it back.
	 */
	sayWhenQuiet(text: string): void
	/**
	 * Takes a text back: drops it if it is still waiting for quiet, and empties the line if it holds
	 * it. A pending `sayLater` is kept, so a result typed just before is still said.
	 */
	withdraw(text: string): void
	/** Marks a write in flight (a tick, an import) until the returned release is called. */
	hold(): () => void
}

/**
 * Roughly how long a screen reader takes per character at its default rate (about 14 a second).
 * A queued text waits this long per character of the line before it, and never less than
 * SETTLE_MS, so the line is heard to the end first.
 */
export const SPEECH_MS_PER_CHAR = 70

/**
 * About how many characters a message speaks. A message built from parts (`Named`) counts the
 * strings in its props, which is close enough to time the wait after it.
 */
function spokenLength(node: ReactNode): number {
	if (typeof node === "string" || typeof node === "number") return String(node).length
	if (Array.isArray(node)) return node.reduce<number>((n, part) => n + spokenLength(part), 0)
	if (isValidElement(node)) {
		const props = node.props as Record<string, ReactNode>
		return Object.values(props).reduce<number>((n, value) => n + spokenLength(value), 0)
	}
	return 0
}

/**
 * The text of the tracker's one polite status region. The last event wins. `busy` reports other
 * reasons a queued text must wait (a result not yet describable, a modal open over the region).
 */
export function useLiveStatus(busy: () => boolean = () => false): LiveStatus {
	const [message, setText] = useState<ReactNode>("")
	const [key, setKey] = useState(0)
	const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
	const queued = useRef<string | null>(null)
	const quiet = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
	const holds = useRef(0)
	const last = useRef<ReactNode>("")
	const unmounted = useRef(false)
	const isBusy = useRef(busy)
	isBusy.current = busy

	useEffect(() => {
		unmounted.current = false
		return () => {
			unmounted.current = true
			clearTimeout(timer.current)
			clearTimeout(quiet.current)
		}
	}, [])

	function setMessage(text: ReactNode) {
		setText(text)
		setKey((n) => n + 1)
	}

	function cancel() {
		clearTimeout(timer.current)
		timer.current = undefined
	}

	// (Re)starts the quiet wait for a queued text. A pending write or a hold re-arms it when it
	// ends; `busy()` is checked again after another wait.
	function armQuiet() {
		clearTimeout(quiet.current)
		quiet.current = undefined
		if (queued.current === null || unmounted.current) return
		const wait = Math.max(SETTLE_MS, spokenLength(last.current) * SPEECH_MS_PER_CHAR)
		quiet.current = setTimeout(() => {
			quiet.current = undefined
			if (queued.current === null || timer.current !== undefined || holds.current > 0) return
			if (isBusy.current()) {
				armQuiet()
				return
			}
			const text = queued.current
			queued.current = null
			write(text)
		}, wait)
	}

	function write(text: ReactNode) {
		setMessage(text)
		last.current = text
		armQuiet()
	}

	return {
		message,
		key,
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
		withdraw(text) {
			if (queued.current === text) {
				queued.current = null
				armQuiet()
			}
			if (last.current === text) {
				setMessage("")
				last.current = ""
			}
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
