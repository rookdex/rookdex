import { useCallback, useState } from "react"

/** The `groupKey` a `setKey` sits in: the set key without its last segment. */
export const groupOfSet = (key: string): string => key.slice(0, key.lastIndexOf("/"))

export interface Folds {
	/** The groups (`groupKey`) and sets (`setKey`) the reader has closed. Everything else is open. */
	closed: ReadonlySet<string>
	/** A group's or set's own toggle event. */
	onFold: (key: string, open: boolean) => void
	/** Opens these groups or sets in the next render. */
	open: (keys: readonly string[]) => void
}

/**
 * Which groups and sets the reader has closed (tracker refresh spec §4.3 for groups, filters spec
 * §3 and §4 for sets and the saved view). The tracker holds it rather than
 * the list, because a closed group renders no cards: the fill total, a jump and a hash arrival all
 * need to know which groups are closed. A new search opens everything again, so a match never sits
 * in a fold the reader closed. A saved view keeps the folds, so its scroll spot holds on return. Pressing a group chip opens its group, and pressing a type chip
 * opens its set and the group around it.
 */
export function useFolds(
	query: string,
	groups: readonly string[],
	sets: readonly string[],
	/** The folds a saved view comes back with. Read on the first render only. */
	initial: readonly string[] = []
): Folds {
	const groupsKey = groups.join(",")
	const setsKey = sets.join(",")
	const [state, setState] = useState(() => ({
		closed: new Set(initial) as ReadonlySet<string>,
		query,
		groupsKey,
		setsKey,
	}))
	let { closed } = state
	if (state.query !== query || state.groupsKey !== groupsKey || state.setsKey !== setsKey) {
		if (state.query !== query) closed = new Set()
		else {
			// Only the chips pressed just now: unpressing another chip leaves the reader's folds alone.
			// Keys are slugs joined by slashes, so a comma never appears inside one.
			const before = new Set([...state.groupsKey.split(","), ...state.setsKey.split(",")])
			const opening = [
				...groups.filter((key) => !before.has(key)),
				...sets.filter((key) => !before.has(key)).flatMap((key) => [key, groupOfSet(key)]),
			]
			if (opening.some((key) => closed.has(key))) {
				const next = new Set(closed)
				for (const key of opening) next.delete(key)
				closed = next
			}
		}
		// Set while rendering, React's pattern for state that follows props, so no frame shows a
		// pressed chip's group still closed.
		setState({ closed, query, groupsKey, setsKey })
	}
	const onFold = useCallback(
		(key: string, open: boolean) =>
			setState((old) => {
				if (open === !old.closed.has(key)) return old
				const next = new Set(old.closed)
				if (open) next.delete(key)
				else next.add(key)
				return { ...old, closed: next }
			}),
		[]
	)
	const open = useCallback(
		(keys: readonly string[]) =>
			setState((old) => {
				if (!keys.some((key) => old.closed.has(key))) return old
				const next = new Set(old.closed)
				for (const key of keys) next.delete(key)
				return { ...old, closed: next }
			}),
		[]
	)
	return { closed, onFold, open }
}
