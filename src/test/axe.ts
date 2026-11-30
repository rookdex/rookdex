import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import { JSDOM, VirtualConsole } from "jsdom"

// axe-core runs inside its own JSDOM window: renderDoc's tests run in the node environment, where
// vitest-axe has no global document. Color contrast needs layout, which jsdom lacks; Lighthouse CI
// checks it on the built page instead. Resolved through Node, so a worktree without its own
// node_modules finds the shared one.
type Axe = { run(context: Document, options?: object): Promise<{ violations: { id: string }[] }> }
const axeSource = readFileSync(
	createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
	"utf8"
)

/** The ids of the axe rules a page breaks. Pass a full document, doctype included. */
export async function axeViolations(html: string): Promise<string[]> {
	const { window } = new JSDOM(html, {
		runScripts: "outside-only",
		virtualConsole: new VirtualConsole(),
	})
	window.eval(axeSource)
	const axe = (window as unknown as { axe: Axe }).axe
	const results = await axe.run(window.document, {
		rules: { "color-contrast": { enabled: false } },
	})
	return results.violations.map((v) => v.id)
}
