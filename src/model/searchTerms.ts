// Search words per seed group, in both languages (tracker search spec §3.2). They carry no page
// language: "car" and "bil" find the same items on /en/ and /nb/. Each entry holds the group's en
// and nb labels (searchTerms.test.ts holds that) plus singulars and common words, because a
// Norwegian plural changes the stem ("motorsykkel" is not inside "Motorsykler").
import { normalize, type SearchTerms } from "./search"

const CHALLENGE = ["challenge", "challenges", "utfordring", "utfordringer"]
// Every vehicle group carries the category word, so "vehicle" finds cars and boats, not only the
// Vehicle challenges.
const VEHICLE = ["vehicle", "vehicles", "kjøretøy"]
const WEAPON = ["weapon", "weapons", "våpen"]
// The Guns tab's own words, on each gun class set too (see the sets below).
const GUN = ["gun", "guns", "skytevåpen"]
// The type words of the Bikes, Watercraft and Aircraft tabs. Service and Standout hold vehicles of
// these types too, so the same words go on those items in BY_TYPE below.
const BIKE = [
	"bike",
	"bikes",
	"motorcycle",
	"motorcycles",
	"motorbike",
	"bicycle",
	"motorsykkel",
	"motorsykler",
	"motorsykler og sykler",
	"sykkel",
	"sykler",
	"mc",
]
const BOAT = ["watercraft", "boat", "boats", "båt", "båter"]
const AIRCRAFT = [
	"aircraft",
	"plane",
	"planes",
	"helicopter",
	"helicopters",
	"fly",
	"helikopter",
	"helikoptre",
	"fly og helikoptre",
]
const GOLF_CART = ["golf cart", "golfbil"]
// The Trucks class's words, also on the trucks that sit in other Service classes (BY_TYPE below).
const TRUCK = ["truck", "trucks", "lastebil", "lastebiler"]
const COMMERCIAL = "commercial"

export const SEARCH_TERMS: SearchTerms = {
	cars: [...VEHICLE, "car", "cars", "bil", "biler"],
	bikes: [...VEHICLE, ...BIKE],
	watercraft: [...VEHICLE, ...BOAT],
	aircraft: [...VEHICLE, ...AIRCRAFT],
	// Only the group's own name. The class words (truck, utrykning, militær) live on the class sets
	// below, and words true of one vehicle only (police, bus, taxi) live per item in BY_TYPE.
	service: [...VEHICLE, "service", "services", "tjeneste", "tjenester", "tjenestekjøretøy"],
	standout: [
		...VEHICLE,
		"standout",
		"standouts",
		"unike kjøretøy",
		"unikt kjøretøy",
		"rare",
		"sjelden",
	],
	mammals: ["mammal", "mammals", "animal", "animals", "pattedyr", "dyr"],
	"reptiles-amphibians": [
		"reptiles & amphibians",
		"reptile",
		"reptiles",
		"amphibian",
		"amphibians",
		"animal",
		"animals",
		"krypdyr og amfibier",
		"krypdyr",
		"amfibie",
		"dyr",
	],
	birds: ["bird", "birds", "animal", "animals", "fugl", "fugler", "dyr"],
	aquatic: [
		"aquatic",
		"fish",
		"sea",
		"marine life",
		"animal",
		"animals",
		"vanndyr",
		"fisk",
		"sjødyr",
		"hav",
		"dyr",
	],
	exploration: [
		"exploration",
		"hidden",
		"collectible",
		"collectibles",
		"utforsking",
		"skjult",
		"samleobjekt",
		"hidden item",
		"hidden items",
		"skjult gjenstand",
		"skjulte gjenstander",
	],
	racing: ["racing", "race", "races", "time trial", "løp", "tidsløp"],
	stunts: ["stunt", "stunts", "jump", "base jump", "hopp"],
	cities: ["city", "cities", "by", "byer"],
	keys: ["keys", "island", "islands", "øy", "øyer"],
	regions: ["region", "regions", "regioner"],
	landmarks: ["landmark", "landmarks", "landemerke", "landemerker"],
	businesses: ["business", "businesses", "shop", "store", "bedrift", "bedrifter", "butikk"],
	// Challenges' tabs. "category/group" keys win over a bare group id, so Challenges' Exploration
	// tab does not take Collections' "hidden" and "collectible" words.
	combat: [...CHALLENGE, "combat", "fight", "kamp"],
	criminal: [...CHALLENGE, "criminal", "crime", "kriminalitet", "kriminell"],
	"challenges/exploration": [...CHALLENGE, "exploration", "explore", "utforsking", "utforske"],
	fitness: [...CHALLENGE, "fitness", "workout", "trening"],
	shopping: [...CHALLENGE, "shopping"],
	sports: [...CHALLENGE, "sports", "sport", "idrett"],
	survival: [...CHALLENGE, "survival", "survivalist", "overlevelse"],
	vehicle: [...CHALLENGE, ...VEHICLE],
	equipment: ["equipment", "gear", "tool", "tools", "utstyr", "verktøy"],
	// Weapons' tabs. Each carries the category word, so "weapon" and "våpen" find all four. Class
	// words like "pistol" or "rifle" stay off the tabs, since a group word matches every item in
	// the group: they live on the class sets below. "firearm" stays off too: search matches inside
	// words, so "fire" would list every gun next to the fire truck. Melee keeps its nb label
	// "Nærkamp", so "kamp" finds the melee weapons next to the Combat challenges; close combat is a
	// fair match there.
	guns: [...WEAPON, "gun", "guns", "skytevåpen"],
	melee: [...WEAPON, "melee", "nærkamp", "nærkampvåpen"],
	explosives: [...WEAPON, "explosive", "explosives", "eksplosiv", "eksplosiver"],
	variants: [...WEAPON, "variant", "variants", "unique weapon", "varianter", "unikt våpen"],
	neighborhoods: ["neighborhood", "neighborhoods", "district", "bydel", "bydeler"],
	// Sets, keyed "set:<id>" (searchFields). A set id means one thing site-wide, as its `set.<id>`
	// label does, so a later category reusing "melee" would share these words. The weapon classes
	// hold on Guns and Variants alike, so "pistol" finds the Klose K17 and its variants, and each
	// gun class carries the Guns tab words, so "gun" finds every gun variant and no melee one.
	// Search matches inside words: "rifle" finds all three rifle classes, "pistol" also finds the
	// SMGs (nb "maskinpistoler", which the label needs) and "machine gun" the SMGs ("submachine
	// gun"). Words true of one launcher only sit in ITEM_TERMS.
	"set:handguns": [
		...GUN,
		"handgun",
		"handguns",
		"pistol",
		"pistols",
		"revolver",
		"revolvers",
		"håndvåpen",
		"pistoler",
		"revolvere",
	],
	"set:smgs": [
		...GUN,
		"smg",
		"smgs",
		"submachine gun",
		"submachine guns",
		"maskinpistol",
		"maskinpistoler",
	],
	"set:shotguns": [...GUN, "shotgun", "shotguns", "hagle", "hagler", "haglgevær", "haglgeværer"],
	// The nb labels say "våpen"; "gevær" stays as a search word, since many will type it.
	"set:assault-rifles": [
		...GUN,
		"assault rifle",
		"assault rifles",
		"automatvåpen",
		"automatgevær",
		"stormgevær",
	],
	"set:tactical-rifles": [
		...GUN,
		"tactical rifle",
		"tactical rifles",
		"taktisk våpen",
		"taktiske våpen",
		"taktisk gevær",
	],
	"set:sniper-rifles": [
		...GUN,
		"sniper",
		"sniper rifle",
		"sniper rifles",
		"snikskytter",
		"skarpskytter",
		"skarpskyttergevær",
		"snikskyttervåpen",
		"snikskyttergevær",
	],
	"set:lmgs": [
		...GUN,
		"lmg",
		"lmgs",
		"light machine gun",
		"light machine guns",
		"lett maskinvåpen",
		"lette maskinvåpen",
		"maskingevær",
	],
	"set:launchers": [
		...GUN,
		"launcher",
		"launchers",
		"heavy weapon",
		"heavy weapons",
		"tunge våpen",
		"tungt våpen",
	],
	"set:melee": ["melee", "nærkamp", "nærkampvåpen"],
	// The Progress classes on the Cars and Service tabs. The type words that used to sit per item
	// (truck, van, lastebil) live here now, since a class holds exactly the vehicles of its type.
	"set:coupes": ["coupe", "coupes", "kupé", "kupéer"],
	"set:muscle-cars": ["muscle car", "muscle cars", "muskelbil", "muskelbiler"],
	"set:off-road": [
		"off-road",
		"off-road vehicles",
		"offroad",
		"terreng",
		"terrengkjøretøy",
		"terrengbil",
	],
	"set:pickups": ["pickup", "pickups", "pickuper"],
	"set:sedans": ["sedan", "sedans", "sedaner"],
	"set:sports-cars": ["sports car", "sports cars", "sportsbil", "sportsbiler"],
	"set:supercars": ["supercar", "supercars", "superbil", "superbiler"],
	"set:suvs": ["suv", "suvs", "suv-er"],
	"set:vans": [COMMERCIAL, "van", "vans", "varebil", "varebiler"],
	"set:trucks": [COMMERCIAL, ...TRUCK],
	"set:utility": [COMMERCIAL, "utility", "utility vehicles", "nyttekjøretøy"],
	"set:emergency": ["emergency", "emergency vehicles", "utrykning", "utrykningskjøretøy"],
	"set:military": ["military", "military vehicles", "militær", "militærkjøretøy"],
	"set:industrial": ["industrial", "industrial vehicles", "industri", "industrikjøretøy"],
	"set:transport": [COMMERCIAL, "transport", "transport vehicles", "transportkjøretøy"],
	// The 25 Standout sets keep the game's names in both languages, so each label is its own word.
	"set:ultra-luxe": ["ultra-luxe", "ultra luxe"],
	"set:street-racer": ["street racer"],
	"set:stock-car": ["stock car"],
	"set:race-bikes": ["race bikes", "race bike"],
	"set:demolition-derby": ["demolition derby"],
	"set:mudder": ["mudder"],
	"set:donks": ["donks", "donk"],
	"set:lowriders": ["lowriders", "lowrider"],
	"set:hot-rods": ["hot rods", "hot rod"],
	"set:ripped-shredded": ["ripped & shredded", "ripped and shredded"],
	"set:retro": ["retro"],
	"set:all-terrain": ["all-terrain", "all terrain"],
	"set:driveshaft-famous": ["driveshaft famous"],
	"set:chopper": ["chopper"],
	"set:topper": ["topper"],
	"set:blinged-up": ["blinged up"],
	"set:girlypop": ["girlypop"],
	"set:patriot": ["patriot"],
	"set:swamp-style": ["swamp style"],
	"set:leonida-man": ["leonida man"],
	"set:fine-art": ["fine art"],
	"set:law-order": ["law & order", "law and order"],
	"set:clout-chaser": ["clout chaser"],
	"set:pedal-power": ["pedal power"],
	"set:throwback": ["throwback"],
}

// Words true of one item only, keyed by item id. A group or set word matches every item in it, so
// "politi" on the Emergency class would list the fire trucks and "garage" on Places every business.
// These rows give single items their own words. searchTerms.test.ts checks that every id is in the
// seed. The launcher rows work the same way: a grenade launcher word on the whole Launchers set would
// make "grenade" list the rocket launcher.
const BY_TYPE: ReadonlyArray<readonly [words: readonly string[], ids: readonly string[]]> = [
	[["police", "politi", "politibil"], ["vehicles/brute-police-riot"]],
	[
		["ambulance", "ambulanse"],
		["vehicles/declasse-ambulance", "vehicles/brute-ambulance"],
	],
	[
		["bus", "buss"],
		[
			"vehicles/whiffler-airport-bus",
			"vehicles/whiffler-bus",
			"vehicles/dashound",
			"vehicles/brute-rental-shuttle-bus",
		],
	],
	[["taxi", "drosje"], ["vehicles/vapid-stanier-taxi"]],
	[
		GOLF_CART,
		[
			"vehicles/nagasaki-caddy",
			"vehicles/maibatsu-caddy-82",
			"vehicles/vapid-golfer-32",
			"vehicles/vapid-brimstone-golfer",
			"vehicles/maibatsu-tactical-caddy",
			"vehicles/maibatsu-glamor-caddy",
			"vehicles/maibatsu-pink-champagne-caddy",
			"vehicles/maibatsu-sweet-land-caddy",
			"vehicles/maibatsu-camo-caddy",
			"vehicles/maibatsu-swampy-sals-caddy",
			"vehicles/maibatsu-celebration-caddy",
			"vehicles/maibatsu-cellerica-caddy",
			"vehicles/maibatsu-donk-caddy",
			"vehicles/maibatsu-lowrider-caddy",
			"vehicles/maibatsu-partytime-caddy",
			"vehicles/maibatsu-punk-putter-caddy",
		],
	],
	// The Stockade is an armored truck in the Emergency class, so the Trucks set's words miss it. Other
	// Service vehicles that may be trucks (MTL Pumper, Dump) get words once a source says what they are.
	[TRUCK, ["vehicles/brute-stockade"]],
	// Aircraft and boats in the Service classes, and the Standouts by the type of their base model.
	// A Standout takes only a tab type (bike, boat, aircraft, golf cart), never a car class word, so
	// a Standout of a Muscle Car or a Trucks base matches its set's words and not the class's.
	[
		AIRCRAFT,
		[
			"vehicles/nagasaki-buzzard-attack-chopper",
			"vehicles/hauners-cargobob",
			"vehicles/hauners-p-996-lazer",
			"vehicles/buckingham-valkyrie",
			"vehicles/buckingham-atlantic-volatus",
			"vehicles/buckingham-avalanche-supervolito",
			"vehicles/buckingham-cellerica-shamal",
			"vehicles/buckingham-dragonfly-volatus",
			"vehicles/lapwing-blazing-mallard",
			"vehicles/lapwing-kyles-mallard",
			"vehicles/bottcher-meteor-duster",
			"vehicles/lapwing-silver-bullet-mallard",
			"vehicles/lapwing-stolen-valor-300-h",
			"vehicles/lapwing-pussycat-mammatus",
			"vehicles/nagasaki-bogskimmer-sea-sparrow",
			"vehicles/lapwing-black-dragon-mallard",
			"vehicles/buckingham-black-dragon-maverick",
			"vehicles/buckingham-lacewing-maverick",
			"vehicles/lapwing-booty-bang-nimbus",
			"vehicles/buckingham-love-fist-shamal",
		],
	],
	[
		BOAT,
		[
			"vehicles/hulls-seacab",
			"vehicles/calder-mosaic-dibnah",
			"vehicles/shitzu-typhoon-squalo",
			"vehicles/calder-ambergris-torlan",
			"vehicles/calder-ocean-pearl-cb69",
			"vehicles/rugger-henshaw-rhode",
			"vehicles/seashark-revolutionary-azure",
			"vehicles/shitzu-shining-sea-squalo",
			"vehicles/airgator-big-game-airboat",
			"vehicles/airgator-dr-sheehans-airboat",
			"vehicles/airgator-kowaachobee-airboat",
			"vehicles/airgator-naughty-boy-airboat",
			"vehicles/airgator-will-o-the-wisp-airboat",
			"vehicles/nagasaki-rudolph-tao",
			"vehicles/seashark-westbound-azure",
			"vehicles/calder-dot-matrix-dibnah",
			"vehicles/shitzu-street-art-squalo",
			"vehicles/lure-predator-cold-case-l35p",
			"vehicles/lure-predator-rainbow-ripple-l20s",
		],
	],
	[
		BIKE,
		[
			"vehicles/dinka-crushed-velvet-double-t",
			"vehicles/principe-emilios-lectro",
			"vehicles/maibatsu-highwayman-sanchez",
			"vehicles/nagasaki-kds-sfb-1000",
			"vehicles/maibatsu-memorial-sanchez",
			"vehicles/maibatsu-pacific-manchez",
			"vehicles/maibatsu-pharaoh-sanchez",
			"vehicles/maibatsu-royal-sanchez",
			"vehicles/nagasaki-smokescreen-carbon-rs",
			"vehicles/maibatsu-tropical-manchez",
			"vehicles/maibatsu-sunset-sanchez",
			"vehicles/nagasaki-tormentor-street-blazer",
			"vehicles/western-oxygen-zombie-bobber",
			"vehicles/ubermacht-dogfight-fcr",
			"vehicles/western-magma-cliffhanger",
			"vehicles/nagasaki-chrome-street-blazer",
			"vehicles/western-dirt-rocket-zombie-bobber",
			"vehicles/dinka-flipside-enduro",
			"vehicles/western-sandblasted-cliffhanger",
			"vehicles/principe-thicc-esskey",
			"vehicles/western-cultist-nightblade",
			"vehicles/western-emerald-zombie-bobber",
			"vehicles/lcc-final-chapter-avarus",
			"vehicles/lcc-hellraiser-avarus",
			"vehicles/lcc-midnight-sun-avarus",
			"vehicles/lcc-monarch-avarus",
			"vehicles/western-searing-zombie-bobber",
			"vehicles/ubermacht-booty-fcr-1000",
			"vehicles/maibatsu-nugget-boomazoom",
			"vehicles/nagasaki-azalea-street-blazer",
			"vehicles/maibatsu-seashell-boomazoom",
			"vehicles/maibatsu-independence-boomazoom",
			"vehicles/maibatsu-spec-ops-boomazoom",
			"vehicles/maibatsu-audacity-sanchez",
			"vehicles/maibatsu-berserker-sanchez",
			"vehicles/maibatsu-donk-boomazoom",
			"vehicles/dinka-donk-verus",
			"vehicles/maibatsu-lowrider-boomazoom",
			"vehicles/maibatsu-myways-manchez",
			"vehicles/maibatsu-speedy-boomazoom",
			"vehicles/maibatsu-yesteryear-boomazoom",
			"vehicles/nagasaki-hung-carbon-rs",
			"vehicles/maibatsu-jackals-sanchez",
			"vehicles/del-perro-candyman-scorcher",
			"vehicles/walter-ghost-cruiser",
			"vehicles/del-perro-glacier-erode",
			"vehicles/tuff-immortal-bmx",
			"vehicles/del-perro-midsummer-erode",
			"vehicles/tuff-millionaire-bmx",
			"vehicles/western-malibu-zombie-bobber",
			"vehicles/principe-burnished-alvino",
			"vehicles/western-blood-fever-sovereign",
			"vehicles/western-obsidian-sovereign",
			"vehicles/western-peacock-sovereign",
			"vehicles/western-driveshaft-sovereign",
		],
	],
	[
		["grenade launcher", "granatkaster"],
		["weapons/hillinger-boomer", "weapons/deever-tech-glr40"],
	],
	[["rocket launcher", "rakettkaster", "rpg", "bazooka"], ["weapons/hauners-h-at"]],
	[["garage", "garasje"], ["vehicles/vehicle-garages"]],
	[
		["garage", "shop", "workshop", "verksted"],
		["vehicles/vehicle-customization", "vehicles/pay-n-spray"],
	],
]

export const ITEM_TERMS: SearchTerms = BY_TYPE.reduce<Record<string, string[]>>(
	(byId, [words, ids]) => {
		for (const id of ids) byId[id] = [...(byId[id] ?? []), ...words]
		return byId
	},
	{}
)

/** Every group needs an entry that contains each locale's label. Returns the problems, if any. */
export function missingTerms(
	groups: string[],
	terms: SearchTerms,
	labels: Record<string, Record<string, string | undefined>>
): string[] {
	const problems: string[] = []
	for (const group of groups) {
		const entry = terms[group]
		if (!entry) {
			problems.push(`${group}: no terms`)
			continue
		}
		const normalized = entry.map(normalize)
		// A "category/group" key carries the group's own labels.
		const labelKey = group.slice(group.indexOf("/") + 1)
		for (const [locale, byGroup] of Object.entries(labels)) {
			const label = byGroup[labelKey]
			if (label === undefined || !normalized.includes(normalize(label)))
				problems.push(`${group}: no ${locale} label "${label ?? ""}"`)
		}
	}
	return problems
}
