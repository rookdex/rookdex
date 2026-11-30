/** The seed id in a `#item-<id>` hash, or null. Never throws. */
export function hashItemId(hash: string): string | null {
	let id: string
	try {
		id = decodeURIComponent(hash.slice(1))
	} catch {
		return null
	}
	return id.startsWith("item-") ? id.slice("item-".length) : null
}

/**
 * The tracker checkbox a `#item-<id>` hash points at, or null (feedback spec §4). Never throws:
 * `decodeURIComponent` throws on a hash like `#item-%`, and `querySelector` would throw on the
 * slash every seed id contains, so this decodes in a try/catch and uses getElementById.
 */
export function hashTarget(hash: string, doc: Document): HTMLInputElement | null {
	const id = hashItemId(hash)
	if (id === null) return null
	const el = doc.getElementById(`item-${id}`)
	return el?.tagName === "INPUT" ? (el as HTMLInputElement) : null
}

/** Opens every `details` around `el`, so a target inside a closed set can take focus and scroll
 *  (spec §3: nothing hides inside a closed set). Each set's toggle event then updates the list's
 *  open state. */
export function openAncestors(el: Element): void {
	for (let node = el.parentElement; node; node = node.parentElement) {
		if (node instanceof HTMLDetailsElement && !node.open) node.open = true
	}
}
