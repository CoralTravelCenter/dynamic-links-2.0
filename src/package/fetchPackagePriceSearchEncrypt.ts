import type {SearchRun} from "../shared/domain/types";
import {doRequestToServer, PACKAGE_ENDPOINTS} from "../api";
import {
    ArrivalLocation,
    ParsedFilters,
    Passenger,
} from "../shared/domain/types";
import {
    PackageAvailableDatesResponse,
    PackageAvailableNightsResponse,
    PackagePriceSearchEncryptPayload,
    PackagePriceSearchEncryptResponse,
} from "../shared/api/types";
import {logEncryptRequest, logEncryptResponse} from "../shared/api/logEncryptRequest";
import {fetchDynamicLinksQuery} from "../shared/query/fetchQuery";
import {dynamicLinksQueryKeys} from "../shared/query/keys";
import {buildPackagePriceSearchPayload} from "./buildPackagePriceSearchPayload";

export async function fetchPackagePriceSearchEncrypt(
    arrivalLocations: ArrivalLocation[],
    availableDatesResponse: PackageAvailableDatesResponse,
    availableNightsResponse: PackageAvailableNightsResponse,
    dates: string[],
    nights: number,
    filters: ParsedFilters,
    passengers: Passenger[],
    run?: SearchRun,
): Promise<PackagePriceSearchEncryptResponse> {
    if (!arrivalLocations.length) {
        throw new Error("Arrival locations array cannot be empty");
    }

    return fetchDynamicLinksQuery({
        run,
        queryKey: dynamicLinksQueryKeys.packagePriceSearchEncrypt({
            locations: arrivalLocations,
            dates,
            nights,
            filters,
            passengers,
        }),
        queryFn: async () => {
            const body: PackagePriceSearchEncryptPayload = buildPackagePriceSearchPayload({
                arrivalLocations,
                availableDatesResponse,
                availableNightsResponse,
                dates,
                nights,
                filters,
                passengers,
            });

            logEncryptRequest("package", PACKAGE_ENDPOINTS.PRICE_SEARCH_ENCRYPT, body);

            const response = await doRequestToServer<PackagePriceSearchEncryptResponse, PackagePriceSearchEncryptPayload>(
                PACKAGE_ENDPOINTS.PRICE_SEARCH_ENCRYPT,
                body, "POST", {run},
            );

            logEncryptResponse("package", PACKAGE_ENDPOINTS.PRICE_SEARCH_ENCRYPT, response);

            return response;
        },
    });
}
