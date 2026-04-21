import {HTML_ATTRIBUTES, SEARCH_DEFAULTS} from "../../constants";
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
    const stars = parseListAttribute(target.getAttribute(HTML_ATTRIBUTES.FILTER_STARS));
    const price = target.getAttribute(HTML_ATTRIBUTES.FILTER_PRICE)?.trim() ?? "";
    const tags = parseListAttribute(target.getAttribute(HTML_ATTRIBUTES.FILTER_TAGS));
    const beachDistance = target.getAttribute(HTML_ATTRIBUTES.FILTER_BEACH_DISTANCE)?.trim() ?? "";

    const nextFilters: Record<string, unknown> = {};

    if (stars.length) {
        nextFilters.stars = stars;
    }

    if (price) {
        nextFilters.price = price;
    }

    if (tags.length) {
        nextFilters.tags = tags;
    }

    if (beachDistance) {
        nextFilters.beachDistance = [beachDistance];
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

export function resolveLinkSearchDates(params: Pick<LinkSearchParams, "period" | "depth" | "nights">): SearchPeriod {
    return params.period ?? calculateDates(params.depth, params.nights);
}

export function asOnlyHotelSearchParams(params: LinkSearchParams): OnlyHotelSearchParams {
    return params;
}

export function asPackageSearchParams(params: LinkSearchParams): PackageSearchParams {
    return params;
}
