/** Columns for a row of category tiles (category model spec §7: no tile may sit alone in a row):
 *  the fewest rows of at most `max`, then the fullest last row. With a max of 5, 6 tiles give
 *  3 + 3 and 11 give 4 + 4 + 3. The tracker and the Dex index share it. */
export function tileColumns(count: number, max = 5): number {
	let best = { columns: 0, rows: Number.POSITIVE_INFINITY, fill: 0 }
	for (let columns = Math.min(count, max); columns >= 2; columns--) {
		const rows = Math.ceil(count / columns)
		const last = count - (rows - 1) * columns
		if (last === 1) continue
		const fill = last / columns
		if (rows < best.rows || (rows === best.rows && fill > best.fill)) best = { columns, rows, fill }
	}
	return best.columns || Math.min(Math.max(count, 1), max)
}
