import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join, relative } from "node:path"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"
import { chunkGroups, sourceGroups } from "./chunk-groups.mjs"

const src = fileURLToPath(new URL("../src/", import.meta.url))
const extensions = [".ts", ".js"]

/** The file behind a src/ path without its extension, or undefined. */
const fileOf = (path: string) =>
	extensions.map((ext) => join(src, path + ext)).find((file) => existsSync(file))

/** Every source file under src/, as src/-relative paths with forward slashes. */
function sourceFiles(dir = src, names = /\.(ts|tsx|js|mjs)$/): string[] {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const path = join(dir, entry.name)
		if (entry.isDirectory()) return sourceFiles(path, names)
		return names.test(entry.name) ? [relative(src, path).replaceAll("\\", "/")] : []
	})
}

const testOf = (name: string) => {
	const found = chunkGroups.find((group) => group.name === name)
	if (!found) throw new Error(`No ${name} group`)
	return found.test
}

describe("chunk groups", () => {
	it("names only modules that exist, so a rename cannot drop one silently", () => {
		for (const { modules } of sourceGroups)
			for (const path of modules) expect(fileOf(path), path).toBeDefined()
	})

	it("captures exactly the listed modules, with either path separator", () => {
		for (const { name, modules } of sourceGroups) {
			const test = testOf(name)
			const captured = sourceFiles()
				.filter((file) => test.test(`/repo/src/${file}`))
				.map((file) => file.replace(/\.\w+$/, ""))
			expect(captured.sort(), name).toEqual([...modules].sort())
			for (const path of modules) {
				const file = relative(src, fileOf(path) as string)
				expect(test.test(`C:\\repo\\src\\${file}`), path).toBe(true)
				expect(test.test(`/repo/node_modules/pkg/src/${file}`), path).toBe(false)
			}
		}
	})

	it("puts React and its DOM renderer in the react group, and no package that only starts alike", () => {
		const test = testOf("react")
		for (const id of [
			"/repo/node_modules/react/index.js",
			"/repo/node_modules/react/jsx-runtime.js",
			"C:\\repo\\node_modules\\react-dom\\client.js",
			"/repo/node_modules/scheduler/index.js",
			"/repo/node_modules/.pnpm/react@19.3.1/node_modules/react/index.js",
		])
			expect(test.test(id), id).toBe(true)
		for (const id of [
			"/repo/node_modules/react-is/index.js",
			"/repo/node_modules/react-remove-scroll/dist/index.js",
			"/repo/node_modules/@astrojs/react/client.js",
			"/repo/src/islands/react.ts",
		])
			expect(test.test(id), id).toBe(false)
	})

	it("puts Vite's preload helper in app and in no other group", () => {
		const helper = "\0vite/preload-helper.js"
		expect(testOf("app").test(helper)).toBe(true)
		for (const { name, test } of chunkGroups.filter((group) => group.name !== "app"))
			expect(test.test(helper), name).toBe(false)
		expect(testOf("app").test("/repo/src/vite/preload-helper.js")).toBe(false)
	})

	it("knows every file with a runtime import(), since each one loads the app group on its pages", () => {
		// The bundler gives each import() the preload helper, which sits in app. Every file below is
		// on a page that loads app already (the tracker, the hub, Settings). Before adding one, check
		// that its pages load app too, or the whole group lands on a page that never needed it. Any
		// argument counts, a variable too. Lines that start as a comment are skipped.
		const dynamic = sourceFiles(src, /\.(ts|tsx|js|mjs|astro)$/)
			.filter((file) => !/(^|\/)test\/|\.test\.tsx?$/.test(file))
			.filter((file) =>
				readFileSync(join(src, file), "utf8")
					.split("\n")
					.some(
						(line) => !/^\s*(\/\/|\/?\*)/.test(line) && /(?<!typeof\s*)\bimport\s*\(/.test(line)
					)
			)
		expect(dynamic.sort()).toEqual([
			"islands/hub/Hub.tsx",
			"model/tracker.ts",
			"pages/[locale]/settings.astro",
		])
	})

	it("imports at runtime only from the module's own group or an earlier one", () => {
		// The bundler pulls a grouped module's imports into its group, so a React import would put
		// React on every content page. Type-only imports leave no code behind.
		const allowed: string[] = []
		for (const { name, modules } of sourceGroups) {
			allowed.push(...modules)
			for (const path of modules) {
				const file = fileOf(path) as string
				const source = readFileSync(file, "utf8")
				// Static imports and re-exports (names, a brace list, or none), then dynamic ones. The
				// names part stops at any other character, so a "from" inside a body never matches.
				const imports = [
					...[
						...source.matchAll(
							/^(?:import|export)\s+(type\s+)?(?:[\w$*\s,]*(?:\{[^}]*\})?\s*from\s*)?"([^"]+)"/gm
						),
					]
						.filter(([, typeOnly]) => !typeOnly)
						.map(([, , from]) => from),
					...[...source.matchAll(/\bimport\(\s*"([^"]+)"\s*\)/g)].map(([, from]) => from),
				]
				for (const from of imports) {
					// "./x", "./x.js" and a folder's "./x" for x/index all name the same module.
					const target = relative(src, join(file, "..", from))
						.replaceAll("\\", "/")
						.replace(/\.[jt]s$/, "")
					const module = fileOf(target) ? target : `${target}/index`
					expect(allowed, `${name}: ${path} imports ${from}`).toContain(module)
				}
			}
		}
	})
})
