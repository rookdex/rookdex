// Chip rows scroll sideways on phones (guides-nav spec §5). Chrome scrolls a focused element into
// view only when none of it shows, so a half-visible chip kept its focus ring clipped. This scrolls
// the chip fully clear on focus; the row's scroll padding keeps it off the fading edge. Instant, so
// reduced motion needs no case. One delegated listener covers every row on the page.
// Keyboard focus only (:focus-visible): a press focuses the chip on mousedown, and scrolling then
// would move the row before mouseup, so the click could miss the chip.
export function wireChipFocus(root: Document): void {
	root.addEventListener("focusin", (event) => {
		const target = event.target as Element | null
		const chip = target?.closest?.(".chip-list a")
		if (chip?.matches(":focus-visible"))
			chip.scrollIntoView({ block: "nearest", inline: "nearest" })
	})
}
