import { createTranslator } from "../lib/i18n/index.js"
import en from "../locales/en.json"
import nb from "../locales/nb.json"
import type { Price } from "../model/prices"
import type { Locale } from "./locales"

export * from "./locales"

/** Every UI string key. en.json is the source; `satisfies` below makes a key missing from another
 *  bundle a type error, and bundles.test.ts catches extra or empty ones. */
export type Key = keyof typeof en
/** A key plural() accepts: `<key>.one` and `<key>.other` both exist. */
export type PluralKey = {
	[K in Key]: K extends `${infer Base}.other` ? (`${Base}.one` extends Key ? Base : never) : never
}[Key]
export type Vars = Record<string, string | number>

const bundles = { en, nb } satisfies Record<Locale, Record<Key, string>>
const i18n = createTranslator(bundles, { fallback: "en" })

/** The vendored library bound to one locale, with Rookdex's money rule (whole kroner, no ",00"). */
export interface Translator {
	readonly locale: Locale
	t(key: Key, vars?: Vars): string
	plural(key: PluralKey, count: number, vars?: Vars): string
	money(price: Price): string
	displayName(tag: Locale): string
}
export type Translate = Translator["t"]

export function translator(locale: Locale): Translator {
	return {
		locale,
		t: (key, vars) => i18n.t(locale, key, vars),
		plural: (key, count, vars) => i18n.plural(locale, key, count, vars),
		money: (price) => i18n.money(locale, price.amount, price.currency, { stripWhole: true }),
		displayName: (tag) => i18n.displayName(tag),
	}
}

export function hasKey(key: string): key is Key {
	return Object.hasOwn(en, key)
}

/** Seed names and text are English only, so a non-English page marks them `lang="en"`. */
export function seedLang(locale: Locale): "en" | undefined {
	return locale === "en" ? undefined : "en"
}

/** A seed category or group label. Seed ids are runtime strings, so an id without a key shows
 *  itself; seed.test.ts keeps every id keyed in both bundles. */
export function seedLabel(t: Translate, kind: "category" | "group" | "set", id: string): string {
	const key = `${kind}.${id}`
	return hasKey(key) ? t(key) : id
}

/** An item's place, "Animals · Birds". A group named like its category (Equipment: "a tile without
 *  tabs has one group named like the category", category model spec §2) adds nothing, so the place
 *  is the category alone and never reads "Equipment · Equipment". */
export function seedPlace(t: Translate, category: string, group: string): string {
	const categoryLabel = seedLabel(t, "category", category)
	const groupLabel = seedLabel(t, "group", group)
	return groupLabel === categoryLabel ? categoryLabel : `${categoryLabel} · ${groupLabel}`
}

/** A category's group names as one line under its name. Empty when its only group is named like
 *  it, for the same reason as seedPlace. */
export function seedGroupLine(t: Translate, category: string, groups: readonly string[]): string {
	const labels = groups.map((group) => seedLabel(t, "group", group))
	const repeatsName = labels.length === 1 && labels[0] === seedLabel(t, "category", category)
	return repeatsName ? "" : labels.join(" · ")
}
