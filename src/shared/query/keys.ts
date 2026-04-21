import {ArrivalLocation, ParsedFilters, Passenger, SearchPeriod} from "../domain/types";
import {stableStringify} from "../lib/stableStringify";

function toLocationIdentity(locations: ArrivalLocation[]) {
    return locations.map((location) => ({
        id: location.id,
        type: location.type,
    }));
}

export const dynamicLinksQueryKeys = {
    onlyHotelArrivalLocations(names: string[]) {
        return [
            "dynamic-links",
            "onlyhotel",
            "arrival-locations",
            stableStringify(names),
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
    packageArrivalLocations(names: string[]) {
        return [
            "dynamic-links",
            "package",
            "arrival-locations",
            stableStringify(names),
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
