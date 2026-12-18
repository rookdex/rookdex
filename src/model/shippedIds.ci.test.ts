// Runs only in the CI job that sets MAIN_SHIPPED_IDS (ci.yml, shipped-ids). Locally it is skipped.
import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import headGaps from "../seed/missing-descriptions.txt?raw"
import headText from "../seed/shipped-ids.txt?raw"
import { seedItems } from "./seed"
import { ciGapsErrors, ciShippedErrors } from "./seedBuild"

const mainPath = process.env.MAIN_SHIPPED_IDS
const gapsPath = process.env.MAIN_GAPS

describe.skipIf(!mainPath)("shipped ids against main", () => {
	it("drops no id that is on main, and every new id starts with its category", () => {
		const mainText = readFileSync(mainPath ?? "", "utf8")
		expect(ciShippedErrors(mainText, headText, seedItems)).toEqual([])
	})

	it("lets no shipped item lose its description (item descriptions spec §5)", () => {
		// Fails, never skips, when the workflow forgets main's list.
		expect(gapsPath, "MAIN_GAPS must be set next to MAIN_SHIPPED_IDS").toBeTruthy()
		// The one PR that adds the list: its ids join once. Nothing else skips the rule.
		if (process.env.GAPS_FILE_ADDED === "1") return
		const mainShipped = readFileSync(mainPath ?? "", "utf8")
		const mainGaps = readFileSync(gapsPath ?? "", "utf8")
		expect(ciGapsErrors(mainGaps, headGaps, mainShipped, seedItems)).toEqual([])
	})
})
