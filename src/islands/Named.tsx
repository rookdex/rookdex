import { Fragment, type ReactNode } from "react"

/** Stands in for the name while a string is translated. A private-use character, so no bundle holds it. */
export const NAME_SLOT = String.fromCharCode(0xe000)

interface Props {
	/** The translated string, with NAME_SLOT where a name goes. */
	text: string
	/** One name fills every slot. A list fills the slots in order, so the first name goes in the
	 *  first slot; a slot past the end of the list gets the last name. */
	name: string | readonly string[]
	/** `"en"` on a non-English page (seedLang), so only the names are read as English. */
	lang?: "en"
}

/**
 * A translated string with seed names inside it. Seed names are English only, so on a Norwegian
 * page each name alone carries `lang="en"` and the words around it keep the page's language. A
 * single name fills every slot, since interpolation fills every placeholder in a translation.
 */
export function Named({ text, name, lang }: Props): ReactNode {
	const [first, ...rest] = text.split(NAME_SLOT)
	if (rest.length === 0) return text
	const names = typeof name === "string" ? [name] : name
	return (
		<>
			{first}
			{rest.map((part, index) => {
				const shown = names[Math.min(index, names.length - 1)]
				return (
					// The parts never reorder, so their position is a stable key.
					// biome-ignore lint/suspicious/noArrayIndexKey: see above
					<Fragment key={index}>
						{lang ? <span lang={lang}>{shown}</span> : shown}
						{part}
					</Fragment>
				)
			})}
		</>
	)
}
