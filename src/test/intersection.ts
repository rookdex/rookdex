import { act } from "@testing-library/react"
import { vi } from "vitest"

/**
 * jsdom has no IntersectionObserver, and the tracker renders every card without one. This one
 * records what each observer watches; `scrollNear` reports every watched element as within reach,
 * as the browser does once the reader scrolls toward it. No ResizeObserver is stubbed, so the card
 * text measure (`useCut`) keeps its own no-observer path.
 */
class FakeIntersectionObserver {
	static live = new Set<FakeIntersectionObserver>()
	watched = new Set<Element>()
	constructor(
		readonly callback: IntersectionObserverCallback,
		readonly options?: IntersectionObserverInit
	) {}
	observe(target: Element) {
		this.watched.add(target)
		FakeIntersectionObserver.live.add(this)
	}
	unobserve(target: Element) {
		this.watched.delete(target)
	}
	disconnect() {
		this.watched.clear()
		FakeIntersectionObserver.live.delete(this)
	}
	takeRecords(): IntersectionObserverEntry[] {
		return []
	}
}

/** Installs the fake for this test; `vi.unstubAllGlobals()` takes it away again. */
export function stubIntersection(): void {
	FakeIntersectionObserver.live.clear()
	vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver)
}

/** The rootMargin of every observer watching something now. */
export function watchedMargins(): (string | undefined)[] {
	return [...FakeIntersectionObserver.live].map((observer) => observer.options?.rootMargin)
}

/** Reports every watched element as within reach once, and renders what that causes. */
export function scrollNear(): void {
	act(() => {
		for (const observer of [...FakeIntersectionObserver.live]) {
			const entries = [...observer.watched].map(
				(target) => ({ target, isIntersecting: true }) as IntersectionObserverEntry
			)
			if (entries.length > 0) {
				observer.callback(entries, observer as unknown as IntersectionObserver)
			}
		}
	})
}
