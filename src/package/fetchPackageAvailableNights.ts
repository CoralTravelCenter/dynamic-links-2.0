import {doRequestToServer, PACKAGE_ENDPOINTS} from "../api";
import {
    PackageAvailableDatesResponse,
    PackageAvailableNightsRequestPayload,
    PackageAvailableNightsResponse,
} from "../shared/api/types";
import {ArrivalLocation} from "../shared/domain/types";
import {dynamicLinksQueryConfig} from "../shared/query/config";
import {fetchDynamicLinksQuery} from "../shared/query/fetchQuery";
import {dynamicLinksQueryKeys} from "../shared/query/keys";
import {buildPackageAvailableNightsRequestPayload} from "./buildPackageRequestPayloads";

/**
 * Выполняет запрос к API PackageTour для получения доступных ночей
 *
 * @param arrivalLocations - Локации прибытия
 * @param availableDates - Ответ от ListAvailableDates, содержащий даты
 * @returns Promise с ответом от API (список доступных ночей)
 * @throws Error если API вернул ошибку
 */
export async function fetchPackageAvailableNights(
    arrivalLocations: ArrivalLocation[],
    availableDatesResponse: PackageAvailableDatesResponse,
): Promise<PackageAvailableNightsResponse> {
    if (!arrivalLocations.length) {
        throw new Error("Arrival locations array cannot be empty");
    }

    const beginDates = availableDatesResponse?.result?.dates?.map((entry) => new Date(entry.date));
    if (!beginDates?.length) {
        throw new Error("No available begin dates found");
    }

    return fetchDynamicLinksQuery({
        queryKey: dynamicLinksQueryKeys.packageAvailableNights({
            locations: arrivalLocations,
            dates: beginDates.map((date) => date.toISOString()),
        }),
        staleTime: dynamicLinksQueryConfig.packageAvailableNights.staleTime,
        gcTime: dynamicLinksQueryConfig.packageAvailableNights.gcTime,
        persistMaxAge: dynamicLinksQueryConfig.packageAvailableNights.persistMaxAge,
        queryFn: () => doRequestToServer<PackageAvailableNightsResponse, PackageAvailableNightsRequestPayload>(
            PACKAGE_ENDPOINTS.LIST_AVAILABLE_NIGHTS,
            buildPackageAvailableNightsRequestPayload(arrivalLocations, beginDates),
        ),
    });
}
