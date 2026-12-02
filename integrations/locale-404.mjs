// Astro integration. Astro names only the root 404 page 404.html; src/pages/[locale]/404.astro
// builds to nb/404/index.html. Cloudflare's 404-page handling serves the nearest 404.html, so this
// moves each one to nb/404.html after the build. It runs before precache and seo-check, which read
// the moved file.
import { rename, rmdir } from "node:fs/promises"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { listFiles } from "./precache.mjs"

const BUILT = /^([^/]+)\/404\/index\.html$/

/** [from, to] for every locale 404 page Astro built, as dist-relative posix paths. */
export function notFoundMoves(files) {
	return files.flatMap((file) => {
		const match = BUILT.exec(file)
		return match ? [[file, `${match[1]}/404.html`]] : []
	})
}

export default function locale404() {
	return {
		name: "rookdex-locale-404",
		hooks: {
			"astro:build:done": async ({ dir, logger }) => {
				const root = fileURLToPath(dir)
				const moves = notFoundMoves(await listFiles(root))
				for (const [from, to] of moves) {
					await rename(join(root, from), join(root, to))
					// rmdir, not rm: it fails if Astro ever puts anything else in the folder.
					await rmdir(join(root, from, ".."))
				}
				logger.info(`locale 404 pages moved: ${moves.map(([, to]) => to).join(", ") || "none"}`)
			},
		},
	}
}
