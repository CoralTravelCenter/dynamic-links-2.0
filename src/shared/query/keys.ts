import {ArrivalLocation, DestinationKind, ParsedFilters, Passenger, SearchPeriod} from "../domain/types";
import {DEFAULT_DEPARTURE_ID} from "../../constants";
import {normalizeLocationName} from "../domain/arrivalLocation";
import {stableStringify} from "../lib/stableStringify";

function toLocationIdentity(locations: ArrivalLocation[]) {
    return locations.map((location) => ({
        id: location.id,
        type: location.type,
    }));
}

export const dynamicLinksQueryKeys = {
    onlyHotelArrivalLocations(names: string[], kind: DestinationKind = "widget") {
        return [
            "dynamic-links",
            "onlyhotel",
            "arrival-locations",
            kind, stableStringify(names.map(normalizeLocationName)),
        ] as const;
    },
    onlyHotelPriceSearchEncrypt(params: {
        locations: ArrivalLocation[];
        dates: SearchPeriod;
        nights: number;
        filters: ParsedFilters;
        passengers: Passenger[];
    }) {
        return [
            "dynamic-links",
            "onlyhotel",
            "encrypt",
            stableStringify({
                ...params,
                locations: toLocationIdentity(params.locations),
            }),
        ] as const;
    },
    packageArrivalLocations(names: string[], departureId: string = DEFAULT_DEPARTURE_ID, kind: DestinationKind = "widget") {
        return [
            "dynamic-links",
            "package",
            "arrival-locations",
            departureId, kind, stableStringify(names.map(normalizeLocationName)),
        ] as const;
    },
    packageAvailableDates(locations: ArrivalLocation[]) {
        return [
            "dynamic-links",
            "package",
            "available-dates",
            stableStringify(toLocationIdentity(locations)),
        ] as const;
    },
    packageAvailableNights(params: {
        locations: ArrivalLocation[];
        dates: string[];
    }) {
        return [
            "dynamic-links",
            "package",
            "available-nights",
            stableStringify({
                dates: params.dates,
                locations: toLocationIdentity(params.locations),
            }),
        ] as const;
    },
    packagePriceSearchEncrypt(params: {
        locations: ArrivalLocation[];
        dates: string[];
        nights: number;
        filters: ParsedFilters;
        passengers: Passenger[];
    }) {
        return [
            "dynamic-links",
            "package",
            "encrypt",
            stableStringify({
                ...params,
                locations: toLocationIdentity(params.locations),
            }),
        ] as const;
    },
};

export function isDirectoryKey(key: readonly unknown[]): boolean {
    return key[0] === "dynamic-links" && (key[1] === "package" || key[1] === "onlyhotel")
        && key[2] === "arrival-locations";
}
