import type { ReactNode } from "react"

/** Stands in for the name while a string is translated. A private-use character, so no bundle holds it. */
export const NAME_SLOT = String.fromCharCode(0xe000)

interface Props {
	/** The translated string, with NAME_SLOT where the name goes. */
	text: string
	name: string
	/** `"en"` on a non-English page (seedLang), so only the name is read as English. */
	lang?: "en"
}

/**
 * A translated string with a seed name inside it. Seed names are English only, so on a Norwegian
 * page the name alone carries `lang="en"` and the words around it keep the page's language.
 */
export function Named({ text, name, lang }: Props): ReactNode {
	const at = text.indexOf(NAME_SLOT)
	if (at < 0) return text
	return (
		<>
			{text.slice(0, at)}
			{lang ? <span lang={lang}>{name}</span> : name}
			{text.slice(at + NAME_SLOT.length)}
		</>
	)
}
