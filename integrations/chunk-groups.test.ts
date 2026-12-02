import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join, relative } from "node:path"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"
import { appModules, chunkGroups, siteModules } from "./chunk-groups.mjs"

const src = fileURLToPath(new URL("../src/", import.meta.url))
const grouped = [...siteModules, ...appModules]
const extensions = [".ts", ".js"]

/** The file behind a src/ path without its extension, or undefined. */
const fileOf = (path: string) =>
	extensions.map((ext) => join(src, path + ext)).find((file) => existsSync(file))

/** Every source file under src/, as src/-relative paths with forward slashes. */
function sourceFiles(dir = src): string[] {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const path = join(dir, entry.name)
		if (entry.isDirectory()) return sourceFiles(path)
		return /\.(ts|tsx|js|mjs)$/.test(entry.name) ? [relative(src, path).replaceAll("\\", "/")] : []
	})
}

const group = (name: string) => {
	const found = chunkGroups.find((candidate) => candidate.name === name)
	if (!found || !(found.test instanceof RegExp)) throw new Error(`No ${name} group`)
	return found.test
}

describe("chunk groups", () => {
	it("names only modules that exist, so a rename cannot drop one silently", () => {
		for (const path of grouped) expect(fileOf(path), path).toBeDefined()
	})

	it("captures exactly the listed modules, with either path separator", () => {
		for (const [name, listed] of [
			["site", siteModules],
			["app", appModules],
		] as const) {
			const test = group(name)
			const captured = sourceFiles()
				.filter((file) => test.test(`/repo/src/${file}`))
				.map((file) => file.replace(/\.\w+$/, ""))
			expect(captured.sort(), name).toEqual([...listed].sort())
			for (const path of listed) {
				const file = fileOf(path)?.slice(src.length - "src/".length)
				expect(test.test(`C:\\repo\\${file?.replaceAll("/", "\\")}`), path).toBe(true)
			}
		}
	})

	it("keeps grouped modules free of packages and of modules outside the groups at runtime", () => {
		// The bundler pulls a grouped module's imports into its group, so a React import would put
		// React on every content page. Type-only imports leave no code behind.
		for (const path of grouped) {
			const file = fileOf(path) as string
			const source = readFileSync(file, "utf8")
			for (const [, typeOnly, from] of source.matchAll(
				/^(?:import|export)\s+(type\s+)?(?:[^"';]*?\s+from\s+)?"([^"]+)"/gm
			)) {
				if (typeOnly) continue
				expect(from.startsWith("."), `${path} imports ${from}`).toBe(true)
				const target = relative(src, join(file, "..", from)).replaceAll("\\", "/")
				expect(grouped, `${path} imports ${from}`).toContain(target)
			}
		}
	})
})
