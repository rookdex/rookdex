// Text folding shared by search and the seed build. A leaf module, so seedBuild.ts can use it
// without importing search.ts, which imports stats.ts, which imports seed.ts.

/** NFD with combining marks removed, lowercase, trimmed, inner whitespace collapsed. ø and æ
 *  are letters, not accents, so they stay. Characters people type as an apostrophe become the
 *  straight one the seed uses: ‘ and ’ (phone keyboards type ’ in "Morgan’s"), ´ (the key by
 *  Backspace on a Norwegian keyboard), the backtick and ʼ. */
export function normalize(text: string): string {
	return text
		.normalize("NFD")
		.replace(/\p{M}/gu, "")
		.replace(/[‘’´`ʼ]/g, "'")
		.toLowerCase()
		.trim()
		.replace(/\s+/g, " ")
}
