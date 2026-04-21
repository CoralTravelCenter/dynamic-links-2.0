import {
    PackageArrivalLocationRequestPayload,
    PackageArrivalLocationResponse,
} from "../shared/api/types";
import {ArrivalLocation, LocationType} from "../shared/domain/types";
import {doRequestToServer, PACKAGE_ENDPOINTS} from "../api";
import {LOCATION_TYPES} from "../constants";
import {dynamicLinksQueryConfig} from "../shared/query/config";
import {fetchDynamicLinksQuery} from "../shared/query/fetchQuery";
import {dynamicLinksQueryKeys} from "../shared/query/keys";
import {
    normalizeCountryLocation,
    normalizeHotelLocation,
} from "../shared/domain/arrivalLocation";
import {buildPackageArrivalLocationRequestPayload} from "./buildPackageRequestPayloads";
import {filterUniqueMatchingHotels} from "../utils";

/**
 * Получает arrival локации для PackageTour на основе списка направлений.
 * Поддерживает как страны, так и точечные отели.
 *
 * @param destinationNames - массив названий стран/отелей
 * @returns Promise<ArrivalLocation[]>
 */
export async function fetchPackageArrivalLocations(destinationNames: string[]): Promise<ArrivalLocation[]> {
    const normalizedDestinationNames = destinationNames
        .map((name) => name.trim())
        .filter(Boolean);

    if (!normalizedDestinationNames.length) {
        throw new Error("Destination names array cannot be empty");
    }

    return fetchDynamicLinksQuery({
        queryKey: dynamicLinksQueryKeys.packageArrivalLocations(normalizedDestinationNames),
        staleTime: dynamicLinksQueryConfig.packageArrivalLocations.staleTime,
        gcTime: dynamicLinksQueryConfig.packageArrivalLocations.gcTime,
        persistMaxAge: dynamicLinksQueryConfig.packageArrivalLocations.persistMaxAge,
        queryFn: async () => {
            const responses = await Promise.all(
                normalizedDestinationNames.map((name) =>
                    doRequestToServer<
                        PackageArrivalLocationResponse,
                        PackageArrivalLocationRequestPayload
                    >(
                        PACKAGE_ENDPOINTS.LIST_ARRIVAL_LOCATIONS,
                        buildPackageArrivalLocationRequestPayload(name),
                    ),
                ),
            );

            const uniqueLocations = filterUniqueMatchingHotels(
                responses,
                normalizedDestinationNames,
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
