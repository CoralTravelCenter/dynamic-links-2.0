import {API_CONFIG, ARRIVAL_REGIONS, FILTERS, SEARCH_DEFAULTS} from "../../constants";
import {
    ArrivalLocation,
    ArrivalLocationCriteria,
    Filter,
    PagingCriteria,
    Passenger,
    OfferConstraints,
    ParsedFilters,
    RoomCriteria,
    isCountryLocation,
} from "./types";
import {addFilters} from "../../utils";

function resolveArrivalRegionFilter(locations: ArrivalLocation[]): Filter | null {
    const countryLocation = locations.find(isCountryLocation);
    const countryName = countryLocation?.name?.trim();

    if (!countryName || !(countryName in ARRIVAL_REGIONS)) {
        return null;
    }

    const [regionId] = ARRIVAL_REGIONS[countryName as keyof typeof ARRIVAL_REGIONS];

    return {
        type: 4,
        values: [{id: regionId, value: regionId, parent: null}],
        providers: null,
    };
}

export function toArrivalLocationCriteria(
    locations: ArrivalLocation[],
): ArrivalLocationCriteria[] {
    return locations.map((location) => ({
        id: location.id,
        type: location.type,
    }));
}

export function buildDefaultRoomCriterias(passengers?: Passenger[]): RoomCriteria[] {
    const resolvedPassengers = passengers?.length
        ? passengers
        : SEARCH_DEFAULTS.passengers;
    const normalizedPassengers = resolvedPassengers.map((passenger) => ({...passenger}));

    return normalizedPassengers.length
        ? [{passengers: normalizedPassengers}]
        : [];
}

export function buildDefaultPagingCriteria(): PagingCriteria {
    return {
        pageNumber: 1,
        pageSize: API_CONFIG.DEFAULT_PAGE_SIZE,
        sortType: API_CONFIG.DEFAULT_SORT_TYPE,
    };
}

export function buildBaselineFilters(locations: ArrivalLocation[]): Filter[] {
    return [
        FILTERS.available ? structuredClone(FILTERS.available) : null,
        resolveArrivalRegionFilter(locations),
    ].filter((filter): filter is Filter => filter !== null);
}

export function buildAdditionalFilters(
    locations: ArrivalLocation[],
    filters: ParsedFilters,
): Filter[] {
    return [...buildBaselineFilters(locations), ...addFilters(filters ?? {})];
}

export function offerConstraints(filters: Filter[]): OfferConstraints {
    const availability = filters.find(f => f.type === 21)?.values ?? [];
    const price = filters.find(f => f.type === 15);
    const constraints: OfferConstraints = {
        available: availability.some(v => v.id === "2"),
        instant: availability.some(v => v.id === "1"),
    };
    if (price) {
        const range = price.values[0]?.value;
        if (!/^\d+-\d+$/.test(range) || price.values.length !== 1) throw new Error("Invalid price range");
        const [low, high] = range.split("-").map(Number);
        if (!Number.isSafeInteger(low) || !Number.isSafeInteger(high) || low > high) {
            throw new Error("Invalid price bounds");
        }
        constraints.price = [low, high];
    }
    return constraints;
}
