import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const css = readFileSync(new URL("./global.css", import.meta.url), "utf8").replace(
	/\/\*[\s\S]*?\*\//g,
	""
)

/** The bodies of every rule whose selector list is exactly `prelude`, at any indent. */
function rules(prelude: string): string {
	const escaped = prelude.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
	const found = [...css.matchAll(new RegExp(`(?<!,)\\n\\t*${escaped} \\{([^}]*)\\}`, "g"))]
	return found.map((m) => m[1]).join("\n")
}

// Titles in full ink, the text under them muted: two lines in the same white blur together.
describe("text steps: titles in full ink, body and meta muted", () => {
	it("mutes the empty Recent finds text under its full-ink heading", () => {
		expect(rules(".stats h3")).toContain("color: var(--text);")
		expect(rules(".stats-empty")).toContain("color: var(--text-muted);")
		expect(rules(".recent-empty")).toContain("color: var(--text-muted);")
		expect(rules(".recent-empty-title")).not.toContain("color: var(--text);")
	})

	it("mutes the day line in the dashboard hero", () => {
		expect(rules(".dash-day")).toContain("color: var(--text-muted);")
		expect(rules(".dash-day")).not.toContain("color: var(--text);")
	})

	// The global .tag is a filled accent pill; muted text on that fill would lose its contrast.
	it("resets the accent fill and the capitals in the quiet tag", () => {
		expect(rules(".tag-quiet")).toContain("background: none;")
		expect(rules(".tag-quiet")).toContain("text-transform: none;")
		expect(rules(".tag-quiet")).toContain("color: var(--text-muted);")
	})
})
