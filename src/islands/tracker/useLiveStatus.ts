import { type ReactNode, useEffect, useRef, useState } from "react"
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
}

/** The text of the tracker's one polite status region. The last event wins. */
export function useLiveStatus(): LiveStatus {
	const [message, setText] = useState<ReactNode>("")
	const [key, setKey] = useState(0)
	const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

	useEffect(() => () => clearTimeout(timer.current), [])

	function setMessage(text: ReactNode) {
		setText(text)
		setKey((n) => n + 1)
	}

	function cancel() {
		clearTimeout(timer.current)
		timer.current = undefined
	}

	return {
		message,
		key,
		say(text) {
			cancel()
			setMessage(text)
		},
		sayLater(text) {
			cancel()
			timer.current = setTimeout(() => {
				timer.current = undefined
				setMessage(text)
			}, SETTLE_MS)
		},
		cancel,
	}
}
