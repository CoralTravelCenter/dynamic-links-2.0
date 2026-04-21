import {
    PackageAvailableDatesRequestPayload,
    PackageAvailableDatesResponse,
} from "../shared/api/types";
import {ArrivalLocation} from "../shared/domain/types";
import {doRequestToServer, PACKAGE_ENDPOINTS} from "../api";
import {dynamicLinksQueryConfig} from "../shared/query/config";
import {fetchDynamicLinksQuery} from "../shared/query/fetchQuery";
import {dynamicLinksQueryKeys} from "../shared/query/keys";
import {buildPackageAvailableDatesRequestPayload} from "./buildPackageRequestPayloads";

/**
 * Выполняет запрос к API PackageTour для получения доступных дат
 *
 * @param arrivalLocations - Локации прибытия, полученные ранее
 * @returns Promise с ответом от API (список доступных дат)
 * @throws Error если API вернул ошибку
 */
export async function fetchPackageAvailableDates(
    arrivalLocations: ArrivalLocation[]
): Promise<PackageAvailableDatesResponse> {
    if (!arrivalLocations.length) {
        throw new Error("Arrival locations array cannot be empty");
    }

    return fetchDynamicLinksQuery({
        queryKey: dynamicLinksQueryKeys.packageAvailableDates(arrivalLocations),
        staleTime: dynamicLinksQueryConfig.packageAvailableDates.staleTime,
        gcTime: dynamicLinksQueryConfig.packageAvailableDates.gcTime,
        persistMaxAge: dynamicLinksQueryConfig.packageAvailableDates.persistMaxAge,
        queryFn: () => doRequestToServer<PackageAvailableDatesResponse, PackageAvailableDatesRequestPayload>(
            PACKAGE_ENDPOINTS.LIST_AVAILABLE_DATES,
            buildPackageAvailableDatesRequestPayload(arrivalLocations),
        ),
    });
}
