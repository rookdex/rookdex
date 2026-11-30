// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest"
import { hashItemId, hashTarget, openAncestors } from "./hash"

beforeEach(() => {
	document.body.innerHTML = `<input type="checkbox" id="item-wildlife/pelican"><p id="item-note"></p>`
})

describe("hashTarget (feedback spec §4)", () => {
	it("finds a checkbox whose id contains a slash", () => {
		expect(hashTarget("#item-wildlife/pelican", document)?.id).toBe("item-wildlife/pelican")
	})

	it("decodes a percent-encoded hash", () => {
		expect(hashTarget("#item-wildlife%2Fpelican", document)?.id).toBe("item-wildlife/pelican")
	})

	it.each([
		"",
		"#",
		"#wildlife/pelican",
		"#item-wildlife/dodo",
		"#item-%",
		"#item-%E0%A4%A",
		"#item-note",
	])("returns null for %j", (hash) => {
		expect(hashTarget(hash, document)).toBeNull()
	})
})

describe("hashItemId", () => {
	it("reads the seed id from an item hash and never throws", () => {
		expect(hashItemId("#item-wildlife%2Fpelican")).toBe("wildlife/pelican")
		expect(hashItemId("#item-wildlife/pelican")).toBe("wildlife/pelican")
		expect(hashItemId("#item-%")).toBeNull()
		expect(hashItemId("#top")).toBeNull()
		expect(hashItemId("")).toBeNull()
	})
})

describe("openAncestors (spec §3)", () => {
	it("opens every ancestor details and leaves others alone", () => {
		document.body.innerHTML = `
			<details id="outer"><summary>o</summary>
				<details id="inner"><summary>i</summary><input id="item-a/b" type="checkbox"></details>
			</details>
			<details id="other"><summary>x</summary></details>`
		openAncestors(document.getElementById("item-a/b") as Element)
		expect((document.getElementById("outer") as HTMLDetailsElement).open).toBe(true)
		expect((document.getElementById("inner") as HTMLDetailsElement).open).toBe(true)
		expect((document.getElementById("other") as HTMLDetailsElement).open).toBe(false)
	})
})
