// @vitest-environment jsdom
import { render } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { translator } from "../i18n"
import { NAME_SLOT, Named } from "./Named"

describe("Named", () => {
	it("marks only the name English inside a Norwegian string", () => {
		const { t } = translator("nb")
		const { container } = render(
			<p>
				<Named text={t("tracker.reportLabel", { name: NAME_SLOT })} name="Pelican" lang="en" />
			</p>
		)
		expect(container.textContent).toBe("Meld fra om feil i Pelican på GitHub (åpnes i ny fane)")
		const marked = container.querySelectorAll("[lang]")
		expect(marked).toHaveLength(1)
		expect(marked[0].getAttribute("lang")).toBe("en")
		expect(marked[0].textContent).toBe("Pelican")
	})

	it("adds no element on an English page", () => {
		const { t } = translator("en")
		const { container } = render(
			<p>
				<Named text={t("tracker.moreLabel", { name: NAME_SLOT })} name="Pelican" />
			</p>
		)
		expect(container.innerHTML).toBe("<p>Full text: Pelican</p>")
	})

	it("keeps $& and braces in a name as plain text", () => {
		const { container } = render(
			<p>
				<Named text={`${NAME_SLOT} er merket som funnet.`} name="$& {name}" lang="en" />
			</p>
		)
		expect(container.textContent).toBe("$& {name} er merket som funnet.")
	})

	it("returns the string unchanged when it has no slot", () => {
		const { container } = render(
			<p>
				<Named text="Hele teksten" name="Pelican" lang="en" />
			</p>
		)
		expect(container.innerHTML).toBe("<p>Hele teksten</p>")
	})

	it("fills every slot, so no private-use character reaches the page", () => {
		const { container } = render(
			<p>
				<Named text={`Meld fra om ${NAME_SLOT} (${NAME_SLOT})`} name="Pelican" lang="en" />
			</p>
		)
		expect(container.textContent).toBe("Meld fra om Pelican (Pelican)")
		expect(container.querySelectorAll("[lang='en']")).toHaveLength(2)
	})
})
