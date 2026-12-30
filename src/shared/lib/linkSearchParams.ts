import {
    FILTER_ATTRIBUTE_VALUE_MAPS,
    FILTERS,
    HTML_ATTRIBUTES,
    SEARCH_DEFAULTS,
} from "../../constants";
import {
    OnlyHotelSearchParams,
    PackageSearchParams,
    ParsedFilters,
    Passenger,
    SearchPeriod,
} from "../domain/types";
import {calculateDates, parseFilters} from "../../utils";

export interface LinkSearchParams {
    destination: string[];
    filters: ParsedFilters;
    period?: SearchPeriod;
    depth?: number;
    nights: number;
    passengers: Passenger[];
}

function parseDestination(target: HTMLAnchorElement): string[] {
    const destinationAttr = target.getAttribute(HTML_ATTRIBUTES.DESTINATION);
    if (!destinationAttr) {
        throw new Error(`Required attribute ${HTML_ATTRIBUTES.DESTINATION} is missing`);
    }

    return destinationAttr
        .split(",")
        .map((destination) => destination.trim())
        .filter(Boolean);
}

function parsePeriod(periodAttr: string | null): SearchPeriod | undefined {
    if (!periodAttr) {
        return undefined;
    }

    if (periodAttr.includes("..")) {
        const [startDate, endDate] = periodAttr
            .split("..")
            .map((value) => value.trim());

        if (!startDate || !endDate) {
            throw new Error(`Invalid format in ${HTML_ATTRIBUTES.PERIOD}`);
        }

        return [startDate, endDate];
    }

    const parts = periodAttr
        .replace(/[\[\]\s'"]/g, "")
        .split(",")
        .map((value) => value.trim());

    if (parts.length !== 2 || !parts[0] || !parts[1]) {
        throw new Error(`Invalid format in ${HTML_ATTRIBUTES.PERIOD}`);
    }

    return [parts[0], parts[1]];
}

function parseListAttribute(value: string | null): string[] {
    if (!value) {
        return [];
    }

    return value
        .split(",")
        .map((entry) => entry.trim())
        .filter(Boolean);
}

function normalizeFilterToken(value: string): string {
    return value.trim().toLowerCase();
}

function formatInvalidValuesError(attributeName: string, invalidValues: string[]): string {
    return `Invalid value(s) in ${attributeName}: ${invalidValues.join(", ")}`;
}

function parseMappedListAttribute(
    target: HTMLAnchorElement,
    attributeName: string,
    valueMap: Record<string, string>,
): string[] {
    const rawValues = parseListAttribute(target.getAttribute(attributeName));
    if (!rawValues.length) {
        return [];
    }

    const invalidValues = rawValues.filter((value) => !(normalizeFilterToken(value) in valueMap));
    if (invalidValues.length) {
        throw new Error(formatInvalidValuesError(attributeName, invalidValues));
    }

    return rawValues.map((value) => valueMap[normalizeFilterToken(value)]);
}

function parseMappedSingleValueAttribute(
    target: HTMLAnchorElement,
    attributeName: string,
    valueMap: Record<string, string>,
): string {
    const rawValue = target.getAttribute(attributeName)?.trim();
    if (!rawValue) {
        return "";
    }

    const normalizedValue = normalizeFilterToken(rawValue);
    const mappedValue = valueMap[normalizedValue];

    if (!mappedValue) {
        throw new Error(formatInvalidValuesError(attributeName, [rawValue]));
    }

    return mappedValue;
}

function parseRangeAttribute(
    target: HTMLAnchorElement,
    attributeName: string,
): string {
    const rawValue = target.getAttribute(attributeName)?.trim();
    if (!rawValue) {
        return "";
    }

    const match = rawValue.match(/^(\d+)\s*-\s*(\d+)$/);
    if (!match) {
        throw new Error(`Invalid range format in ${attributeName}: ${rawValue}`);
    }

    const minValue = Number.parseInt(match[1], 10);
    const maxValue = Number.parseInt(match[2], 10);

    if (minValue > maxValue) {
        throw new Error(`Invalid range in ${attributeName}: min cannot be greater than max`);
    }

    return `${minValue}-${maxValue}`;
}

function parseLegacyTagsAttribute(target: HTMLAnchorElement): string[] {
    const rawValues = parseListAttribute(target.getAttribute(HTML_ATTRIBUTES.FILTER_TAGS));
    if (!rawValues.length) {
        return [];
    }

    const invalidValues = rawValues.filter((value) => {
        const normalizedValue = normalizeFilterToken(value);
        return !(normalizedValue in FILTER_ATTRIBUTE_VALUE_MAPS.legacyTags) && !(normalizedValue in FILTERS);
    });

    if (invalidValues.length) {
        throw new Error(formatInvalidValuesError(HTML_ATTRIBUTES.FILTER_TAGS, invalidValues));
    }

    return rawValues.map((value) => {
        const normalizedValue = normalizeFilterToken(value);
        return FILTER_ATTRIBUTE_VALUE_MAPS.legacyTags[normalizedValue as keyof typeof FILTER_ATTRIBUTE_VALUE_MAPS.legacyTags]
            ?? normalizedValue;
    });
}

function cloneDefaultPassengers(): Passenger[] {
    return SEARCH_DEFAULTS.passengers.map((passenger) => ({...passenger}));
}

function isPassengerRecord(value: unknown): value is Passenger {
    if (!value || typeof value !== "object") {
        return false;
    }

    const candidate = value as Partial<Passenger>;
    const passengerType = candidate.passengerType;
    const age = candidate.age;

    if (typeof passengerType !== "number" || !Number.isFinite(passengerType) || !Number.isInteger(passengerType)) {
        return false;
    }

    if (typeof age !== "number" || !Number.isFinite(age) || age < 0) {
        return false;
    }

    if (candidate.birthDate !== undefined && typeof candidate.birthDate !== "string") {
        return false;
    }

    return true;
}

function parsePassengers(target: HTMLAnchorElement): Passenger[] {
    const passengersAttr = target.getAttribute(HTML_ATTRIBUTES.PASSENGERS)
        ?? target.getAttribute(HTML_ATTRIBUTES.PASSENGERS_ALIAS);

    if (!passengersAttr) {
        return cloneDefaultPassengers();
    }

    let parsedValue: unknown;

    try {
        parsedValue = JSON.parse(passengersAttr);
    } catch {
        throw new Error(`Invalid JSON in ${HTML_ATTRIBUTES.PASSENGERS}`);
    }

    if (!Array.isArray(parsedValue) || parsedValue.length === 0 || !parsedValue.every(isPassengerRecord)) {
        throw new Error(`Invalid format in ${HTML_ATTRIBUTES.PASSENGERS}`);
    }

    return parsedValue.map((passenger) => ({
        passengerType: passenger.passengerType,
        age: passenger.age,
        ...(passenger.birthDate ? {birthDate: passenger.birthDate} : {}),
    }));
}

function parseStructuredFilters(target: HTMLAnchorElement): ParsedFilters {
    const stars = parseMappedListAttribute(
        target,
        HTML_ATTRIBUTES.FILTER_STARS,
        FILTER_ATTRIBUTE_VALUE_MAPS.stars,
    );
    const hotelKinds = parseMappedListAttribute(
        target,
        HTML_ATTRIBUTES.FILTER_HOTEL_KINDS,
        FILTER_ATTRIBUTE_VALUE_MAPS.hotelKinds,
    );
    const mealTypes = parseMappedListAttribute(
        target,
        HTML_ATTRIBUTES.FILTER_MEAL_TYPES,
        FILTER_ATTRIBUTE_VALUE_MAPS.mealTypes,
    );
    const concepts = parseMappedListAttribute(
        target,
        HTML_ATTRIBUTES.FILTER_CONCEPTS,
        FILTER_ATTRIBUTE_VALUE_MAPS.concepts,
    );
    const price = parseRangeAttribute(target, HTML_ATTRIBUTES.FILTER_PRICE);
    const beachDistance = parseMappedSingleValueAttribute(
        target,
        HTML_ATTRIBUTES.FILTER_BEACH_DISTANCE,
        FILTER_ATTRIBUTE_VALUE_MAPS.beachDistance,
    );
    const airportDistance = parseMappedSingleValueAttribute(
        target,
        HTML_ATTRIBUTES.FILTER_AIRPORT_DISTANCE,
        FILTER_ATTRIBUTE_VALUE_MAPS.airportDistance,
    );
    const beachTypes = parseMappedListAttribute(
        target,
        HTML_ATTRIBUTES.FILTER_BEACH_TYPES,
        FILTER_ATTRIBUTE_VALUE_MAPS.beachTypes,
    );
    const waterEntry = parseMappedListAttribute(
        target,
        HTML_ATTRIBUTES.FILTER_WATER_ENTRY,
        FILTER_ATTRIBUTE_VALUE_MAPS.waterEntry,
    );
    const beachOwnership = parseMappedListAttribute(
        target,
        HTML_ATTRIBUTES.FILTER_BEACH_OWNERSHIP,
        FILTER_ATTRIBUTE_VALUE_MAPS.beachOwnership,
    );
    const waterFeatures = parseMappedListAttribute(
        target,
        HTML_ATTRIBUTES.FILTER_WATER_FEATURES,
        FILTER_ATTRIBUTE_VALUE_MAPS.waterFeatures,
    );
    const kidsFeatures = parseMappedListAttribute(
        target,
        HTML_ATTRIBUTES.FILTER_KIDS_FEATURES,
        FILTER_ATTRIBUTE_VALUE_MAPS.kidsFeatures,
    );
    const tags = parseLegacyTagsAttribute(target);

    const nextFilters: Record<string, unknown> = {};

    if (stars.length) {
        nextFilters.stars = stars;
    }

    if (hotelKinds.length) {
        nextFilters.hotelKinds = hotelKinds;
    }

    if (mealTypes.length) {
        nextFilters.mealTypes = mealTypes;
    }

    if (concepts.length) {
        nextFilters.concepts = concepts;
    }

    if (price) {
        nextFilters.price = price;
    }

    if (beachDistance) {
        nextFilters.beachDistance = [beachDistance];
    }

    if (airportDistance) {
        nextFilters.airportDistance = [airportDistance];
    }

    if (beachTypes.length) {
        nextFilters.beachTypes = beachTypes;
    }

    if (waterEntry.length) {
        nextFilters.waterEntry = waterEntry;
    }

    if (beachOwnership.length) {
        nextFilters.beachOwnership = beachOwnership;
    }

    if (waterFeatures.length) {
        nextFilters.waterFeatures = waterFeatures;
    }

    if (kidsFeatures.length) {
        nextFilters.kidsFeatures = kidsFeatures;
    }

    if (tags.length) {
        nextFilters.tags = tags;
    }

    return Object.keys(nextFilters).length ? nextFilters : null;
}

function mergeParsedFilters(
    legacyFilters: ParsedFilters,
    structuredFilters: ParsedFilters,
): ParsedFilters {
    if (!structuredFilters) {
        return legacyFilters;
    }

    if (!legacyFilters) {
        return structuredFilters;
    }

    if ("raw" in legacyFilters) {
        return structuredFilters;
    }

    if ("raw" in structuredFilters) {
        return legacyFilters;
    }

    return {
        ...legacyFilters,
        ...structuredFilters,
    };
}

export function extractLinkSearchParams(target: HTMLAnchorElement): LinkSearchParams {
    if (!(target instanceof HTMLAnchorElement)) {
        throw new Error("Target element is missing");
    }

    const destination = parseDestination(target);
    const period = parsePeriod(target.getAttribute(HTML_ATTRIBUTES.PERIOD));
    const depthAttr = target.getAttribute(HTML_ATTRIBUTES.DEPTH_DAYS);
    const nightsAttr = target.getAttribute(HTML_ATTRIBUTES.NIGHTS);
    const filters = mergeParsedFilters(
        parseFilters(target.getAttribute(HTML_ATTRIBUTES.FILTER)),
        parseStructuredFilters(target),
    );

    const parsedNights = Number.parseInt(nightsAttr ?? "", 10);
    const nights = Number.isFinite(parsedNights) ? parsedNights : SEARCH_DEFAULTS.nights;
    const passengers = parsePassengers(target);

    if (period) {
        return {
            destination,
            filters,
            period,
            nights,
            passengers,
        };
    }

    const parsedDepth = Number.parseInt(depthAttr ?? "", 10);
    const depth = Number.isFinite(parsedDepth) ? parsedDepth : SEARCH_DEFAULTS.depthDays;

    return {
        destination,
        filters,
        depth,
        nights,
        passengers,
    };
}

export function resolveLinkSearchDates(params: Pick<LinkSearchParams, "period" | "depth" | "nights">, today?: string): SearchPeriod {
    return params.period ?? calculateDates(params.depth, params.nights, today);
}

export function asOnlyHotelSearchParams(params: LinkSearchParams): OnlyHotelSearchParams {
    return params;
}

export function asPackageSearchParams(params: LinkSearchParams): PackageSearchParams {
    return params;
}
