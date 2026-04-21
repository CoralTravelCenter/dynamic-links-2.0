import {OnlyHotelArrivalLocationRequestPayload, OnlyHotelArrivalLocationResponse} from "../shared/api/types";
import {ArrivalLocation, LocationType} from "../shared/domain/types";
import {doRequestToServer, ONLY_HOTEL_ENDPOINTS} from "../api";
import {LOCATION_TYPES} from "../constants";
import {filterUniqueMatchingHotels} from "../utils";
import {dynamicLinksQueryConfig} from "../shared/query/config";
import {fetchDynamicLinksQuery} from "../shared/query/fetchQuery";
import {dynamicLinksQueryKeys} from "../shared/query/keys";
import {
    normalizeCountryLocation,
    normalizeHotelLocation,
} from "../shared/domain/arrivalLocation";

/**
 * Получает локации для списка названий отелей/направлений.
 * Возвращает уникальные и корректно типизированные локации (страна/отель).
 */
export async function fetchOnlyHotelLocations(hotelNames: string[]): Promise<ArrivalLocation[]> {
    const normalizedHotelNames = hotelNames
        .map((name) => name.trim())
        .filter(Boolean);

    if (!normalizedHotelNames.length) {
        throw new Error("hotelNames must be a non-empty array");
    }

    return fetchDynamicLinksQuery({
        queryKey: dynamicLinksQueryKeys.onlyHotelArrivalLocations(normalizedHotelNames),
        staleTime: dynamicLinksQueryConfig.onlyHotelArrivalLocations.staleTime,
        gcTime: dynamicLinksQueryConfig.onlyHotelArrivalLocations.gcTime,
        persistMaxAge: dynamicLinksQueryConfig.onlyHotelArrivalLocations.persistMaxAge,
        queryFn: async () => {
            const responses = await Promise.all(
                normalizedHotelNames.map((name) =>
                    doRequestToServer<OnlyHotelArrivalLocationResponse, OnlyHotelArrivalLocationRequestPayload>(
                        ONLY_HOTEL_ENDPOINTS.LIST_ARRIVAL_LOCATIONS,
                        {text: name},
                    ),
                ),
            );

            const uniqueLocations: ArrivalLocation[] = filterUniqueMatchingHotels(
                responses,
                normalizedHotelNames,
            );

            const processedLocations: ArrivalLocation[] = [];

            for (const location of uniqueLocations) {
                let processedLocation: ArrivalLocation | null = null;

                switch (location.type as LocationType) {
                    case LOCATION_TYPES.COUNTRY:
                        processedLocation = normalizeCountryLocation(location);
                        break;
                    case LOCATION_TYPES.HOTEL:
                        processedLocation = normalizeHotelLocation(location);
                        break;
                    default:
                        continue;
                }

                if (processedLocation) {
                    processedLocations.push(processedLocation);
                }
            }

            return processedLocations;
        },
    });
}
