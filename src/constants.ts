import { Filter } from "./shared/domain/types";
import { createFilterTemplate } from "./shared/lib/createFilterTemplate";

export const SEARCH_DEFAULTS = {
	depthDays: 14,
	nights: 7,
	passengers: [
		{ age: 20, passengerType: 0 },
		{ age: 20, passengerType: 0 },
	],
} as const;

export const HTML_ATTRIBUTES = {
	TYPE: "data-search-type", // тип поиска: package | onlyhotel | onlyflight
	DESTINATION: "data-search-destination", // направление (страна, город, курорт и т.п.)
	DEPTH_DAYS: "data-search-depth-days", // глубина поиска в днях
	NIGHTS: "data-search-nights", // количество ночей
	PERIOD: "data-search-period", // диапазон дат: YYYY-MM-DD..YYYY-MM-DD или [YYYY-MM-DD, YYYY-MM-DD]
	PASSENGERS: "data-search-passengers", // массив пассажиров JSON
	PASSENGERS_ALIAS: "data-search-pearson", // legacy alias для совместимости
	FILTER: "data-search-filter", // legacy фильтры: JSON-строка ({stars, price, ...})
	FILTER_STARS: "data-search-filter-stars",
	FILTER_PRICE: "data-search-filter-price",
	FILTER_HOTEL_KINDS: "data-search-filter-hotel-kinds",
	FILTER_MEAL_TYPES: "data-search-filter-meal-types",
	FILTER_CONCEPTS: "data-search-filter-concepts",
	FILTER_BEACH_DISTANCE: "data-search-filter-beach-distance",
	FILTER_AIRPORT_DISTANCE: "data-search-filter-airport-distance",
	FILTER_BEACH_TYPES: "data-search-filter-beach-types",
	FILTER_WATER_ENTRY: "data-search-filter-water-entry",
	FILTER_BEACH_OWNERSHIP: "data-search-filter-beach-ownership",
	FILTER_WATER_FEATURES: "data-search-filter-water-features",
	FILTER_KIDS_FEATURES: "data-search-filter-kids-features",
	FILTER_TAGS: "data-search-filter-tags", // legacy alias для смешанных tag-фильтров
} as const;

export const FILTER_ATTRIBUTE_VALUE_MAPS = {
	stars: {
		"5": "5",
		"4": "4",
		"3": "3",
		"2": "2",
	},
	hotelKinds: {
		special: "special",
		boutique: "boutique",
		cruise: "cruise",
	},
	mealTypes: {
		"ultra-all-inclusive": "ultra-all-inclusive",
		"all-inclusive": "all-inclusive",
		"full-board": "full-board",
		"half-board": "half-board",
		breakfast: "breakfast",
		"no-meals": "no-meals",
		"special-meals": "special-meals",
	},
	concepts: {
		spa: "spa",
		"elite-service": "elite-service",
		"starway-award": "starway-award",
		"adults-only": "adults-only",
		deluxe: "deluxe",
		excursions: "excursions",
		"coral-family-club": "coral-family-club",
		"coral-group-hotels": "coral-group-hotels",
		aquapark: "aquapark",
	},
	beachDistance: {
		"50m": "50m",
		"250m": "250m",
		"500m": "500m",
	},
	airportDistance: {
		"30km": "30km",
		"60km": "60km",
		"90km": "90km",
	},
	beachTypes: {
		pebble: "beach-type-pebble",
		sand: "beach-type-sand",
		platform: "beach-type-platform",
		"pebble-and-sand": "beach-type-pebble-and-sand",
		rocky: "beach-type-rocky",
	},
	waterEntry: {
		pebble: "water-entry-pebble",
		sand: "water-entry-sand",
		"pebble-and-sand": "water-entry-pebble-and-sand",
		rocky: "water-entry-rocky",
	},
	beachOwnership: {
		private: "beach-ownership-private",
		public: "beach-ownership-public",
		"private-in-public": "beach-ownership-private-in-public",
	},
	waterFeatures: {
		slides: "slides",
		"child-slides": "child-slides",
		"adult-pool": "adult-pool",
		"heated-pool": "heated-pool",
		"indoor-pool": "indoor-pool",
	},
	kidsFeatures: {
		"mini-club": "mini-club",
		"kids-animation": "kids-animation",
		"kids-pool": "kids-pool",
		"kids-menu": "kids-menu",
		"kids-corner": "kids-corner",
		potty: "potty",
		playground: "playground",
		"high-chair": "high-chair",
		stroller: "stroller",
		crib: "crib",
		nanny: "nanny",
	},
	legacyTags: {
		ai: "ai",
		elite: "elite",
		cfc: "cfc",
		cg: "cg",
		family: "family",
		privatebeach: "privatebeach",
		"5stars": "5stars",
		"4stars": "4stars",
		"3stars": "3stars",
		"2stars": "2stars",
	},
} as const;

export const LOCATION_TYPES = {
	COUNTRY: 0,
	HOTEL: 7,
} as const;

export const API_CONFIG = {
	DEFAULT_PAGE_SIZE: 20,
	DEFAULT_SORT_TYPE: 0,
	DEFAULT_RESERVATION_TYPE: 2,
	DEFAULT_IMAGE_SIZES: [0],
} as const;

export const FILTERS: Record<string, Filter> = {
	// Availability
	available: createFilterTemplate({ type: 21, ids: "2" }),
	"instant-confirmation": createFilterTemplate({ type: 21, ids: "1" }),

	// Hotel category
	"5": createFilterTemplate({ type: 2, ids: "5" }),
	"4": createFilterTemplate({ type: 2, ids: "4" }),
	"3": createFilterTemplate({ type: 2, ids: "3" }),
	"2": createFilterTemplate({ type: 2, ids: "2" }),
	special: createFilterTemplate({ type: 2, ids: "8" }),
	boutique: createFilterTemplate({ type: 2, ids: "27" }),
	cruise: createFilterTemplate({ type: 2, ids: "9" }),

	// Legacy hotel category aliases
	"5stars": createFilterTemplate({ type: 2, ids: "5" }),
	"4stars": createFilterTemplate({ type: 2, ids: "4" }),
	"3stars": createFilterTemplate({ type: 2, ids: "3" }),
	"2stars": createFilterTemplate({ type: 2, ids: "2" }),

	// Meal types
	"ultra-all-inclusive": createFilterTemplate({ type: 5, ids: "1" }),
	"all-inclusive": createFilterTemplate({ type: 5, ids: "2" }),
	"full-board": createFilterTemplate({ type: 5, ids: "4" }),
	"half-board": createFilterTemplate({ type: 5, ids: "3" }),
	breakfast: createFilterTemplate({ type: 5, ids: "5" }),
	"no-meals": createFilterTemplate({ type: 5, ids: "6" }),
	"special-meals": createFilterTemplate({ type: 5, ids: "8" }),

	// Legacy meal shortcut
	ai: createFilterTemplate({ type: 5, ids: ["1", "2"], providers: [] }),

	// Hotel concepts
	spa: createFilterTemplate({ type: 3, ids: "2" }),
	"elite-service": createFilterTemplate({ type: 3, ids: "1" }),
	deluxe: createFilterTemplate({ type: 3, ids: "49" }),
	"starway-award": createFilterTemplate({ type: 3, ids: "41" }),
	"adults-only": createFilterTemplate({ type: 3, ids: "25" }),
	excursions: createFilterTemplate({ type: 3, ids: "12" }),
	"coral-family-club": createFilterTemplate({ type: 3, ids: "3" }),
	"coral-group-hotels": createFilterTemplate({ type: 3, ids: "39", providers: [] }),
	aquapark: createFilterTemplate({ type: 3, ids: "57" }),

	// Legacy concept aliases
	elite: createFilterTemplate({ type: 3, ids: ["49", "1"] }),
	cfc: createFilterTemplate({ type: 3, ids: "3" }),
	cg: createFilterTemplate({ type: 3, ids: "39", providers: [] }),
	family: createFilterTemplate({ type: 3, ids: "5" }),

	// Range filters
	price: createFilterTemplate({ type: 15, ids: "", value: "0-100000", providers: [] }),

	// Distance filters
	"50m": createFilterTemplate({ type: 25, ids: "0-50" }),
	"250m": createFilterTemplate({ type: 25, ids: "50-250" }),
	"500m": createFilterTemplate({ type: 25, ids: "250-500" }),
	"30km": createFilterTemplate({ type: 23, ids: "0-30" }),
	"60km": createFilterTemplate({ type: 23, ids: "30-60" }),
	"90km": createFilterTemplate({ type: 23, ids: "60-90" }),

	// Beach: type
	"beach-type-pebble": createFilterTemplate({ type: 6, ids: "11", parentId: "1" }),
	"beach-type-sand": createFilterTemplate({ type: 6, ids: "13", parentId: "1" }),
	"beach-type-platform": createFilterTemplate({ type: 6, ids: "36", parentId: "1" }),
	"beach-type-pebble-and-sand": createFilterTemplate({ type: 6, ids: "35", parentId: "1" }),
	"beach-type-rocky": createFilterTemplate({ type: 6, ids: "12", parentId: "1" }),

	// Beach: water entry
	"water-entry-pebble": createFilterTemplate({ type: 6, ids: "37", parentId: "2" }),
	"water-entry-sand": createFilterTemplate({ type: 6, ids: "38", parentId: "2" }),
	"water-entry-pebble-and-sand": createFilterTemplate({ type: 6, ids: "40", parentId: "2" }),
	"water-entry-rocky": createFilterTemplate({ type: 6, ids: "39", parentId: "2" }),

	// Beach: ownership
	"beach-ownership-private": createFilterTemplate({ type: 6, ids: "32", parentId: "3" }),
	"beach-ownership-public": createFilterTemplate({ type: 6, ids: "33", parentId: "3" }),
	"beach-ownership-private-in-public": createFilterTemplate({
		type: 6,
		ids: "34",
		parentId: "3",
	}),

	// Legacy beach alias
	privatebeach: createFilterTemplate({
		type: 6,
		ids: "32",
		parentId: "3",
		parentProviders: [],
	}),

	// Pools and aquapark
	slides: createFilterTemplate({ type: 12, ids: "8" }),
	"child-slides": createFilterTemplate({ type: 12, ids: "9" }),
	"adult-pool": createFilterTemplate({ type: 12, ids: "23" }),
	"heated-pool": createFilterTemplate({ type: 12, ids: "7" }),
	"indoor-pool": createFilterTemplate({ type: 12, ids: "4" }),

	// Kids
	"mini-club": createFilterTemplate({ type: 11, ids: "5" }),
	"kids-animation": createFilterTemplate({ type: 11, ids: "61" }),
	"kids-pool": createFilterTemplate({ type: 11, ids: "2" }),
	"kids-menu": createFilterTemplate({ type: 11, ids: "62" }),
	"kids-corner": createFilterTemplate({ type: 11, ids: "63" }),
	potty: createFilterTemplate({ type: 11, ids: "66" }),
	playground: createFilterTemplate({ type: 11, ids: "25" }),
	"high-chair": createFilterTemplate({ type: 11, ids: "64" }),
	stroller: createFilterTemplate({ type: 11, ids: "67" }),
	crib: createFilterTemplate({ type: 11, ids: "65" }),
	nanny: createFilterTemplate({ type: 11, ids: "6" }),
};

export const ARRIVAL_REGIONS = {
	["Турция"]: ["1-0", "turtsiya"],
	["ОАЭ"]: ["31-0", "oae"],
	["Египет"]: ["12-0", "egipet"],
	["Вьетнам"]: ["41-0", "vyetnam"],
	["Куба"]: ["48-0", "kuba"],
	["Маврикий"]: ["63-0", "mavrikiy"],
	["Малайзия"]: ["118-0", "malayziya"],
	["Мальдивы"]: ["35-0", "malydivy"],
	["Марокко"]: ["45-0", "marokko"],
	["Мексика"]: ["98-0", "meksika"],
	["Россия"]: ["3-0", "rossiya"],
	["Таиланд"]: ["33-0", "tailand"],
	["Танзания"]: ["60-0", "tanzaniya"],
	["Тунис"]: ["34-0", "tunis"],
	["Узбекистан"]: ["49-0", "uzbekistan"],
	["Филиппины"]: ["251-0", "filippiny"],
	["Шри-Ланка"]: ["40-0", "shrilanka"],
	["Азербайджан"]: ["7-0", "azerbaydzhan"],
	["Армения"]: ["5-0", "armeniya"],
	["Бахрейн"]: ["282-0", "bahreyn"],
	["Беларусь"]: ["8-0", "belarus"],
	["Болгария"]: ["10-0", "bolgariya"],
	["Грузия"]: ["15-0", "gruziya"],
	["Доминиканская Республика"]: ["36-0", "dominikanskayarespublika"],
	["Индия"]: ["52-0", "indiya"],
	["Греция"]: ["43-0", "gretsiya"],
	["Абхазия"]: ["278-0", "abhaziya"],
	["Андорра"]: ["72-0", "andorra"],
	["Иордания"]: ["58-0", "iordaniya"],
	["Испания"]: ["112-3-42_72", "barselona"],
	["Индонезия"]: ["38-0", "indoneziya"],
	["Италия"]: ["18-0", "italiya"],
	["Казахстан"]: ["19-0", "kazahstan"],
	["Кипр"]: ["216-0", "kipr"],
	["Китай"]: ["37-0", "kitay"],
	["Сейшелы"]: ["39-0", "seyshely"],
	["Черногория"]: ["80-0", "chernogoriya"],
	["Хорватия"]: ["108-0", "horvatiya"],
} as const;

export const REDIRECT_SERVICE_PARAM_KEYS = {
	productType: "p",
	w: "w",
	s: "s",
	ws: "ws",
} as const;

export type RedirectServiceParamName = keyof typeof REDIRECT_SERVICE_PARAM_KEYS;
export type RedirectServiceParams = Partial<Record<RedirectServiceParamName, string>>;

export const REDIRECT_SERVICE_DEFAULTS = {
	onlyHotel: {
		productType: "2",
		w: "0",
		s: "0",
	},
	package: {
		productType: "1",
		w: "0",
		s: "0",
		ws: "10",
	},
} as const satisfies Record<"onlyHotel" | "package", RedirectServiceParams>;

export const DEFAULT_DEPARTURE = "Москва";
export const DEFAULT_DEPARTURE_ID = "2671-5";
export const DEFAULT_DEPARTURE_FRIENDLY = "moskva";
