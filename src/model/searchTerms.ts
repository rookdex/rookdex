// Search words per seed group, in both languages (tracker search spec §3.2). They carry no page
// language: "car" and "bil" find the same items on /en/ and /nb/. Each entry holds the group's en
// and nb labels (searchTerms.test.ts holds that) plus singulars and common words, because a
// Norwegian plural changes the stem ("motorsykkel" is not inside "Motorsykler").
import { normalize, type SearchTerms } from "./search"

const CHALLENGE = ["challenge", "challenges", "utfordring", "utfordringer"]
const CHEAT = ["cheat", "cheats", "cheat code", "cheat codes", "juksekode", "juksekoder"]
// Every vehicle group carries the category word, so "vehicle" finds cars and boats, not only the
// Vehicle challenges.
const VEHICLE = ["vehicle", "vehicles", "kjøretøy"]
const WEAPON = ["weapon", "weapons", "våpen"]
// The Guns tab's own words, on each gun class set too (see the sets below).
const GUN = ["gun", "guns", "skytevåpen"]
// The type words of the Bikes, Watercraft and Aircraft tabs. Service and Standout hold vehicles of
// these types too, so the same words sit under "type:<id>" below for their `type`.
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
// The Trucks class's words, also on the trucks that sit in other Service classes ("type:truck"): the
// Stockade, an armored truck in Emergency. Other Service vehicles that may be trucks (MTL Pumper,
// Dump) take the type once a source says what they are.
const TRUCK = ["truck", "trucks", "lastebil", "lastebiler"]
const COMMERCIAL = "commercial"

// The Gangs and Robberies categories' own words, on every one of their tabs.
const GANG = [
	"gang",
	"gangs",
	"gjeng",
	"gjenger",
	"illegal operation",
	"illegal operations",
	"ulovlig operasjon",
	"ulovlige operasjoner",
]
const ROBBERY = ["robbery", "robberies", "rob", "ran", "rane"]
// The game's 100 % lines for the store tabs: Stick Ups and Smash 'n' Grabs.
const STICK_UP = ["stick up", "stick ups", "stick-up"]
const SMASH = ["smash 'n' grab", "smash 'n' grabs", "smash n grab", "smash and grab"]
const BANK = ["bank", "banks", "bank job", "bank jobs", "banker", "bankran"]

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
	// The Animals tabs, in the game's order. Each carries the category word, so "animal" and "dyr"
	// find all eight.
	hunting: ["hunting", "hunt", "animal", "animals", "jakt", "dyr"],
	fishing: ["fishing", "fish", "animal", "animals", "fiske", "fisk", "dyr"],
	mammals: ["mammal", "mammals", "animal", "animals", "pattedyr", "dyr"],
	// A group word matches every item in the group, so "cat" also lists the dogs here. The tab
	// mixes them with no split in the game, so there is no set to hang the words on instead.
	"cats-dogs": [
		"cats & dogs",
		"cats and dogs",
		"cat",
		"cats",
		"dog",
		"dogs",
		"pet",
		"pets",
		"animal",
		"animals",
		"katter og hunder",
		"katt",
		"katter",
		"hund",
		"hunder",
		"kjæledyr",
		"dyr",
	],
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
	// The Other tab's id is other-animals: a label key "group.other" would read as the plural form of
	// "group" in the locale bundles (bundles.test.ts).
	"other-animals": ["other", "animal", "animals", "annet", "dyr"],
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
	// Activities' seven tabs. Sports shares its id with Challenges' Sports tab, so it takes a
	// "category/group" key and leaves the challenge words behind. The game calls the Race Challenges
	// time trials, so the retired Time Trials guess is found there.
	"activities/sports": ["sports", "sport", "idrett"],
	racing: ["racing", "race", "races", "løp"],
	"race-challenges": [
		"race challenge",
		"race challenges",
		"time trial",
		"time trials",
		"løpsutfordring",
		"løpsutfordringer",
		"tidsløp",
	],
	"shooting-ranges": [
		"shooting range",
		"shooting ranges",
		"shooting",
		"gold medal",
		"skytebane",
		"skytebaner",
		"skyting",
	],
	games: [
		"games",
		"game",
		"video game",
		"video games",
		"arcade",
		"spill",
		"videospill",
		"tv-spill",
	],
	stunts: ["stunt", "stunts", "jump", "hopp"],
	"top-fun-drones": [
		"top fun drones",
		"top fun",
		"drone",
		"drones",
		"drone race",
		"drone races",
		"time trial",
		"time trials",
		"droner",
		"tidsløp",
		"droneløp",
	],
	cities: ["city", "cities", "by", "byer"],
	keys: ["keys", "island", "islands", "øy", "øyer"],
	regions: ["region", "regions", "regioner"],
	landmarks: ["landmark", "landmarks", "landemerke", "landemerker"],
	businesses: ["business", "businesses", "shop", "store", "bedrift", "bedrifter", "butikk"],
	// Places' three map types. They took over from one umbrella item each (now retired), so the old
	// names and aliases live here: "pay n spray", "mod shop" and "garasje" still find them.
	// "garage", "shop", "workshop" and "verksted" were the old umbrella items' words for the Pay 'n'
	// Sprays and mod shops together, so they stay on both.
	"pay-n-sprays": [
		"pay 'n' spray",
		"pay 'n' sprays",
		"pay n spray",
		"respray",
		"lakkering",
		"garage",
		"shop",
		"workshop",
		"verksted",
	],
	"mod-shops": [
		"mod shop",
		"mod shops",
		"vehicle customization",
		"customization shop",
		"garage",
		"workshop",
		"verksted",
		"verksteder",
	],
	garages: ["garage", "garages", "vehicle garage", "garasje", "garasjer"],
	contacts: ["contact", "contacts", "kontakt", "kontakter", "fence", "heler"],
	kingfishers: [...GANG, "kingfishers", "kingfisher"],
	"kolt-associates": [...GANG, "kolt & associates", "kolts & associates", "kolt"],
	m7: [...GANG, "m7"],
	"la-polilla-negra": [...GANG, "la polilla negra", "polilla"],
	"final-chapter": [...GANG, "final chapter", "final chapter mc", "biker", "bikers"],
	san4san: [...GANG, "san4san"],
	"ptt-youngins": [...GANG, "ptt youngin$", "ptt youngins", "ptt"],
	"guardia-brothers": [...GANG, "the guardia brothers", "guardia brothers", "guardia"],
	"other-criminals": [...GANG, "other criminals", "andre kriminelle"],
	"convenience-stores": [
		...ROBBERY,
		...STICK_UP,
		"convenience stores",
		"convenience store",
		"nærbutikker",
		"nærbutikk",
		"gas station",
		"bensinstasjon",
	],
	"liquor-stores": [
		...ROBBERY,
		...STICK_UP,
		"liquor stores",
		"liquor store",
		"brennevinsbutikker",
		"brennevinsbutikk",
	],
	"fast-food-joints": [
		...ROBBERY,
		...STICK_UP,
		"fast food joints",
		"fast food joint",
		"fast food",
		"gatekjøkken",
		"restaurant",
	],
	// "jewellery" is on purpose: a search word for players who spell it the British way.
	"jewelry-stores": [
		...ROBBERY,
		...SMASH,
		"jewelry stores",
		"jewelry store",
		"jeweler",
		"jewellery",
		"gullsmeder",
		"gullsmed",
		"smykker",
	],
	"pawn-shops": [
		...ROBBERY,
		...SMASH,
		"pawn shops",
		"pawn shop",
		"pawn",
		"pantelånere",
		"pantelåner",
	],
	"payday-loans": [
		...ROBBERY,
		"payday loans",
		"payday loan",
		"payday loan jobs",
		"lånebutikker",
		"lånebutikk",
	],
	"fleeca-banks": [...ROBBERY, ...BANK, "fleeca banks", "fleeca", "fleeca-banker"],
	"shorefront-banks": [...ROBBERY, ...BANK, "shorefront banks", "shorefront", "shorefront-banker"],
	lombanks: [...ROBBERY, ...BANK, "lombanks", "lombank", "lombanker"],
	"independent-banks": [
		...ROBBERY,
		...BANK,
		"independent banks",
		"independent bank",
		"uavhengige banker",
	],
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
	// Cheats' tabs. Each carries the category word, so "cheat" and "juksekode" find all five. Combat
	// is keyed "cheats/combat", so it takes none of the Combat challenges' words.
	player: [...CHEAT, "player", "spiller"],
	"cheats/combat": [...CHEAT, "combat", "kamp"],
	"spawn-vehicle": [...CHEAT, "spawn vehicle", "spawn", "skaff kjøretøy", "kjøretøy"],
	environment: [...CHEAT, "environment", "weather", "time of day", "miljø", "vær"],
	"screen-filters": [
		...CHEAT,
		"screen filters",
		"screen filter",
		"filter",
		"filters",
		"skjermfiltre",
		"skjermfilter",
		"filtre",
	],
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
	// Vehicle types, keyed "type:<id>" (searchFields): a seed item's `type`, which a Service vehicle
	// names and a Standout takes from its `base` (category model spec §3). A Standout of a car takes
	// no type, so it matches its own set's words and never a car class word such as "muscle car".
	"type:bike": BIKE,
	"type:boat": BOAT,
	"type:aircraft": AIRCRAFT,
	"type:golf-cart": GOLF_CART,
	"type:truck": TRUCK,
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
	// County sets, shared by Places' Pay 'n' Sprays and mod shops and the five Robberies store tabs.
	"set:mariana-county": ["mariana county"],
	"set:vicedale-county": ["vice-dale county", "vice dale county"],
	"set:leonard-county": ["leonard county"],
	"set:kelly-county": ["kelly county"],
	"set:lummox-county": ["lummox county"],
	// Robberies' bank tabs, split as IGN's map splits them.
	"set:small-banks": ["small banks", "small bank", "små banker", "liten bank"],
	"set:vault-banks": ["vault banks", "vault", "vaults", "big bank", "banker med hvelv", "hvelv"],
	// Activities' tiles. Sports: Bret's Target Decks sit under the Hunting tile.
	"set:hunting": ["hunting", "hunt", "jakt", "bret", "target deck", "target decks"],
	"set:mini-golf": ["mini golf", "minigolf", "golf"],
	"set:golf": ["golf", "golf course", "golf courses", "golfbane", "golfbaner"],
	"set:basketball": ["basketball", "hoop", "hoops", "basketballkurv", "kurv"],
	"set:pool": ["pool", "pool opponent", "billiards", "biljard"],
	// Racing venues keep the game's names in both languages. The retired Street Races and Off-Road
	// Races guesses are these two venues, so their names are found here.
	"set:hit-n-run-vc": [
		"hit 'n' run vc",
		"hit 'n run",
		"hit n run",
		"street race",
		"street races",
		"gateløp",
	],
	"set:animal-crackers": [
		"animal crackers",
		"off-road race",
		"off-road races",
		"offroad race",
		"terrengløp",
	],
	"set:gellhorn-international-raceway": ["gellhorn international raceway", "gellhorn raceway"],
	"set:boone-speedway": ["boone speedway"],
	"set:ambrosia-raceway": ["ambrosia raceway"],
	"set:thrillbilly-mud-club": ["thrillbilly mud club", "mud club"],
	// Shooting courses, with the range that holds them.
	"set:saloon-range": ["saloon range", "rodgers ranch"],
	"set:hunting-range": ["hunting range", "rodgers ranch"],
	"set:zombie-range": ["zombie range", "rodgers ranch"],
	"set:cops-and-robbers-range": ["cops & robbers range", "cops and robbers", "rodgers ranch"],
	"set:market-range": ["market range", "rodgers ranch"],
	"set:alien-range": ["alien range", "rodgers ranch"],
	"set:three-point-range": ["3-point range", "3 point", "three point", "griffin"],
	"set:hook-range": ["hook range", "griffin"],
	"set:loop-range": ["loop range", "griffin"],
	"set:maze-range": ["maze range", "griffin"],
	"set:compound-range": ["compound range", "griffin"],
	"set:villa-range": ["villa range", "griffin"],
	// Stunts' tiles. The retired Stunt Jumps and Base Jumps guesses are the first and the last.
	"set:stunt-jumps": ["stunt jumps", "stunt jump", "stunthopp"],
	"set:under-the-bridges": [
		"under the bridges",
		"under the bridge",
		"under broene",
		"under broen",
		"bridge",
		"bridges",
	],
	"set:knife-flights": ["knife flights", "knife flight", "knivflyging"],
	"set:base-jumps": ["base jumps", "base jump", "basehopp", "parachute", "fallskjerm"],
	// Top Fun Drones locations keep the game's names in both languages.
	"set:drones-ambrosia": ["ambrosia"],
	"set:drones-balsero": ["balsero"],
	"set:drones-buckskin-swamp": ["buckskin swamp"],
	"set:drones-capri": ["capri"],
	"set:drones-dalton-island": ["dalton island"],
	"set:drones-downtown": ["downtown"],
	"set:drones-draper-island": ["draper island"],
	"set:drones-hamlet": ["hamlet"],
	"set:drones-millport": ["millport"],
	"set:drones-moreau": ["moreau", "moreau sawmill"],
	"set:drones-port-gellhorn": ["port gellhorn"],
	"set:drones-vc-beach": ["vice beach"],
	"set:drones-waning-sands": ["waning sands"],
	"set:drones-watson-bay": ["watson bay"],
	// Collections' tabs after Exploration, and the tiles inside each tab as sets (the game's names;
	// card sets and Kenton's wrecks keep them in nb too). Kenton's Treasures carries "sunken treasure",
	// the old umbrella item's alias, and Wyman's Cars the old "Classic Car Collection". Search matches
	// inside words (tracker search spec § 3.1, which Norwegian compounds need), so the required labels
	// "Collectible Cards" and "WAiNK Locations" make "car" list the 480 cards and "cat" the 108 WAiNK
	// scans next to the vehicles and the cats. Kept: the labels are the game's names.
	"kentons-treasures": [
		"kenton's treasures",
		"kentons skatter",
		"kenton",
		"treasure",
		"treasures",
		"sunken treasure",
		"shipwreck",
		"wreck",
		"diving",
		"skatt",
		"skatter",
		"vrak",
		"dykking",
		"collectible",
		"collectibles",
		"samleobjekt",
	],
	"collectible-cards": [
		"collectible cards",
		"samlekort",
		"card",
		"cards",
		"collectible card",
		"kort",
		"collectible",
		"collectibles",
		"samleobjekt",
	],
	waink: [
		"waink locations",
		"waink-steder",
		"waink",
		"scan",
		"scans",
		"skann",
		"skanning",
		"collectible",
		"collectibles",
		"samleobjekt",
	],
	"ahol-street-art": [
		"ahol street art",
		"ahol-gatekunst",
		"ahol",
		"street art",
		"geographies of trash",
		"trash",
		"gatekunst",
		"søppel",
		"collectible",
		"collectibles",
		"samleobjekt",
	],
	murals: [
		"1010 murals",
		"1010-veggmalerier",
		"1010",
		"mural",
		"murals",
		"veggmaleri",
		"veggmalerier",
		"collectible",
		"collectibles",
		"samleobjekt",
	],
	"set:del-ocio": [
		"nuestra señora del ocio",
		"doubloon",
		"doubloons",
		"story wreck",
		"dublon",
		"dubloner",
	],
	"set:etica-laxa": ["nuestra señora de la ética laxa"],
	"set:la-noche": ["nuestra señora de la noche"],
	"set:cinco-torres": ["urca de cinco torres"],
	"set:lujuriosa": ["nuestra señora lujuriosa"],
	"set:santa-sierra": ["urca de santa sierra"],
	"set:bobcat-dive-site": ["bobcat dive site"],
	"set:belpoint-strait": ["belpoint strait"],
	"set:vice-city-flamingos": ["vice city flamingos"],
	"set:vice-city-narcos": ["vice city narcos"],
	"set:vice-city-manatees": ["vice city manatees"],
	"set:club-de-futbol": ["vice city club de fútbol", "club de futbol"],
	"set:liberty-city-swingers": ["liberty city swingers", "liberty swingers"],
	"set:liberty-city-penetrators": ["liberty city penetrators"],
	"set:liberty-city-wrath": ["liberty city wrath"],
	"set:los-santos-corkers": ["los santos corkers"],
	"set:los-santos-panic": ["los santos panic"],
	"set:los-santos-pounders": ["los santos pounders"],
	"set:backyard-wrestling": [
		"backyard wrestling",
		"b.a.m. backyard wrestling",
		"wrestling",
		"bryting",
	],
	"set:top-hooker": ["america's next top hooker"],
	"set:delights-dancers": ["delights dancers", "delights", "delights cabaret"],
	"set:jack-of-hearts-dancers": ["jack of hearts dancers", "jack of hearts"],
	"set:nine1nine-dancers": ["nine1nine dancers", "nine1nine"],
	"set:legends-of-ratface": ["the legends of ratface", "legends of ratface", "ratface"],
	"set:right-wing": ["right wing: america's hero", "right wing"],
	"set:ed-comics-universe": ["ed comics universe", "ed universe", "ed comics"],
	"set:waink-landmarks": ["landmarks", "landemerker", "landmark", "landemerke"],
	"set:waink-curiosities": ["curiosities", "kuriositeter", "curiosity", "kuriositet"],
	"set:waink-sculptures": ["sculptures", "skulpturer", "sculpture", "statue", "skulptur"],
	"set:peewees-billboards": [
		"peewees billboards",
		"peewees-reklametavler",
		"peewees",
		"billboard",
		"billboards",
		"reklametavle",
	],
	"set:no-flusher-tags": [
		"no flusher tags",
		"no flusher-merker",
		"no flusher",
		"noflusher",
		"tag",
		"tags",
		"utility marking",
		"merke",
	],
	"set:underwater-discoveries": [
		"underwater discoveries",
		"undervannsfunn",
		"underwater",
		"diving",
		"dykking",
		"discovery",
		"undervann",
		"funn",
	],
	"set:magazines": [
		"magazines, books & comics",
		"blader, bøker og tegneserier",
		"magazine",
		"magazines",
		"book",
		"books",
		"comic",
		"comics",
		"blad",
		"bok",
		"bøker",
		"tegneserie",
		"tegneserier",
	],
	"set:book-swaps": [
		"book swaps",
		"bokbytter",
		"book swap",
		"book",
		"books",
		"bokbytte",
		"bok",
		"bøker",
	],
	"set:meditations": [
		"meditations",
		"meditasjoner",
		"meditation",
		"meditate",
		"meditation spot",
		"meditasjon",
		"meditere",
	],
	"set:cocaine-flamingos": [
		"cocaine flamingos",
		"kokainflamingoer",
		"cocaine flamingo",
		"flamingo",
		"flamingos",
		"kokainflamingo",
		"flamingoer",
	],
	"set:sniper-of-la-perle": [
		"the sniper of la perle",
		"unique playlist",
		"playlist",
		"poster",
		"spilleliste",
		"plakat",
	],
	"set:vault-radio": [
		"the vault radio",
		"the vault",
		"unique playlist",
		"playlist",
		"poster",
		"spilleliste",
		"plakat",
	],
	"set:jason-styles": [
		"jason's magazine styles",
		"jasons bladstiler",
		"discovered styles",
		"style",
		"styles",
		"magazine style",
		"jason",
		"stil",
		"stiler",
		"frisyre",
	],
	"set:lucia-styles": [
		"lucia's magazine styles",
		"lucias bladstiler",
		"discovered styles",
		"style",
		"styles",
		"magazine style",
		"lucia",
		"stil",
		"stiler",
		"sminke",
		"frisyre",
	],
	"set:magazine-tattoos": [
		"magazine tattoos",
		"bladtatoveringer",
		"discovered styles",
		"tattoo",
		"tattoos",
		"magazine tattoo",
		"tatovering",
		"tatoveringer",
	],
	"set:luxury-watches": [
		"luxury watches",
		"luksusklokker",
		"discovered styles",
		"watch",
		"watches",
		"luxury watch",
		"klokke",
		"klokker",
		"armbåndsur",
	],
	"set:wymans-cars": [
		"wyman's cars",
		"wymans biler",
		"wyman",
		"find cars for wyman",
		"classic car collection",
		"classic car",
		"classic cars",
		"veteranbil",
		"veteranbiler",
	],
	"set:ahol-mattresses": ["mattresses", "madrasser", "mattress", "madrass"],
	// "tyre" is on purpose: a search word for players who spell it the British way.
	"set:ahol-tires": ["tires", "dekk", "tire", "tyre"],
	"set:ahol-wheels": ["wheels", "hjul", "wheel"],
	"set:ahol-fridges": ["fridges", "kjøleskap", "fridge", "refrigerator"],
	"set:ahol-armchairs": ["armchairs", "lenestoler", "armchair", "lenestol"],
	"set:ahol-tvs": ["tvs", "tv-er", "tv", "television", "tv-apparat"],
	"set:ahol-containers": ["containers", "containere", "container"],
	"set:ahol-cones": ["cones", "kjegler", "cone", "traffic cone", "kjegle", "trafikkjegle"],
	"set:ahol-buckets": ["buckets", "bøtter", "bucket", "bøtte"],
	"set:ahol-pallets": ["pallets", "paller", "pallet", "pall"],
	"set:ahol-chairs": ["chairs", "stoler", "chair", "stol"],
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
		["grenade launcher", "granatkaster"],
		["weapons/hillinger-boomer", "weapons/deever-tech-glr40"],
	],
	[["rocket launcher", "rakettkaster", "rpg", "bazooka"], ["weapons/hauners-h-at"]],
	// The pets on the Animals Other tab, whose names do not all say dog or cat, so "hund" finds them
	// next to the Cats & Dogs tab. Gertrude is a poodle and Gomez a cat (GTABase's entry pages).
	[
		["dog", "hund"],
		[
			"animals/ride-em-chihuahua",
			"animals/alien-frenchie",
			"animals/cartoon-labrador",
			"animals/diva-poodle",
			"animals/rainbow-poodle",
			"animals/gertrude",
			"animals/festive-poodle",
			"animals/police-poodle",
			"animals/bob-cut-maltese",
		],
	],
	[
		["cat", "katt"],
		["animals/patriot-cat", "animals/gomez", "animals/baby-bonnet-cat"],
	],
	// The Hunting and Other tabs hold birds, reptiles and mammals side by side, so their tab words
	// say nothing of kind. These rows let "fugl", "krypdyr", "amfibie" and "pattedyr" find them
	// too, as the Birds, Reptiles & Amphibians and Mammals tab words do for the rest. The pets keep
	// to their own dog and cat words, as the Cats & Dogs tab does, and Karkinos, a giant crab,
	// takes the crab words the two Aquatic crabs have.
	[
		["bird", "birds", "fugl", "fugler"],
		[
			"animals/canada-goose",
			"animals/wild-turkey",
			"animals/wild-white-tom",
			"animals/mosaic-mottled-duck",
			"wildlife/duck",
			"animals/dodo",
			"animals/mutated-american-herring-gull",
			"animals/mutated-eastern-brown-pelican",
			"animals/mutated-mottled-duck",
		],
	],
	[
		["reptile", "reptiles", "krypdyr"],
		[
			"animals/albino-american-alligator",
			"wildlife/american-alligator",
			"animals/albino-spectacled-caiman",
			"animals/american-crocodile",
			"animals/blue-axanthic-iguana",
			"animals/box-turtle",
			"animals/corn-snake",
			"animals/eastern-coral-snake",
			"wildlife/snake",
			"wildlife/green-iguana",
			"animals/gulf-coast-box-turtle",
			"animals/cottonmouth",
			"animals/kingsnake",
			"animals/nile-monitor",
			"animals/snapping-turtle",
			"animals/softshell-turtle",
			"animals/spectacled-caiman",
			"animals/super-red-iguana",
			"animals/unique-swamp-alligator",
			"animals/unique-crocodile",
			"animals/mutated-american-crocodile",
			"animals/burmese-python",
		],
	],
	[["amphibian", "amphibians", "amfibie", "amfibier"], ["animals/cane-toad"]],
	[
		["mammal", "mammals", "pattedyr"],
		[
			"animals/american-black-bear",
			"wildlife/fox",
			"animals/black-fox",
			"animals/eastern-cottontail-rabbit",
			"wildlife/squirrel",
			"animals/eastern-spotted-skunk",
			"animals/gloriana-opossum",
			"animals/golden-fox",
			"animals/gray-fox",
			"animals/black-bobcat",
			"wildlife/bobcat",
			"animals/black-panther",
			"wildlife/florida-panther",
			"animals/marsh-rabbit",
			"animals/nine-banded-armadillo",
			"animals/north-american-river-otter",
			"animals/northern-albino-raccoon",
			"animals/northern-black-coyote",
			"animals/northern-coyote",
			"wildlife/raccoon",
			"animals/northern-silver-coyote",
			"animals/nutria",
			"animals/piebald-whitetail-buck",
			"animals/round-tailed-muskrat",
			"animals/soot-spotted-cottontail-rabbit",
			"animals/spotted-wild-boar",
			"animals/white-river-otter",
			"wildlife/deer",
			"wildlife/boar",
			"animals/unique-black-bear",
			"animals/unique-wild-boar",
			"animals/unique-coyote",
			"animals/unique-buck",
			"animals/unique-white-fox",
			"animals/unique-panther",
			"animals/polar-bear",
			"animals/pretty-pig",
			"animals/snowbird-raccoon",
			"animals/star-spangled-raccoon",
		],
	],
	[
		["crab", "crabs", "krabbe", "krabber"],
		["animals/blue-land-crab", "animals/stone-crab", "animals/karkinos"],
	],
	// Gellhorn's three race series share one venue set, so each Keep It PG race carries the series
	// name. Superbikes and Supercars stay off: search matches inside words, so "bike" and "car"
	// would list those races next to the vehicles.
	// The money cheat's only name is "$250,000", and search keeps the comma, so the plain number and
	// the money words need their own terms.
	[["money", "cash", "250000", "250k", "penger", "kontanter"], ["cheats/250000"]],
	[
		["keep it pg"],
		[
			"activities/race-basic-loop",
			"activities/race-short-loop",
			"activities/race-intermediate-loop-ccw",
			"activities/race-long-loop",
			"activities/race-rallycross-loop",
		],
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
