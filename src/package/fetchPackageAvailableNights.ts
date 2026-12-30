import type {SearchRun} from "../shared/domain/types";
import {doRequestToServer, PACKAGE_ENDPOINTS} from "../api";
import {
    PackageAvailableDatesResponse,
    PackageAvailableNightsRequestPayload,
    PackageAvailableNightsResponse,
} from "../shared/api/types";
import {ArrivalLocation} from "../shared/domain/types";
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
    run?: SearchRun,
): Promise<PackageAvailableNightsResponse> {
    if (!arrivalLocations.length) {
        throw new Error("Arrival locations array cannot be empty");
    }

    const beginDates = availableDatesResponse?.result?.dates?.map((entry) => new Date(entry.date));
    if (!beginDates?.length) {
        throw new Error("No available begin dates found");
    }

    return fetchDynamicLinksQuery({
        run,
        queryKey: dynamicLinksQueryKeys.packageAvailableNights({
            locations: arrivalLocations,
            dates: beginDates.map((date) => date.toISOString()),
        }),
        queryFn: () => doRequestToServer<PackageAvailableNightsResponse, PackageAvailableNightsRequestPayload>(
            PACKAGE_ENDPOINTS.LIST_AVAILABLE_NIGHTS,
            buildPackageAvailableNightsRequestPayload(arrivalLocations, beginDates), "POST", {run},
        ),
    });
}
