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
import {dynamicLinksQueryConfig} from "../shared/query/config";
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
): Promise<PackagePriceSearchEncryptResponse> {
    if (!arrivalLocations.length) {
        throw new Error("Arrival locations array cannot be empty");
    }

    return fetchDynamicLinksQuery({
        queryKey: dynamicLinksQueryKeys.packagePriceSearchEncrypt({
            locations: arrivalLocations,
            dates,
            nights,
            filters,
            passengers,
        }),
        staleTime: dynamicLinksQueryConfig.encryptRequest.staleTime,
        gcTime: dynamicLinksQueryConfig.encryptRequest.gcTime,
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
                body,
            );

            logEncryptResponse("package", PACKAGE_ENDPOINTS.PRICE_SEARCH_ENCRYPT, response);

            return response;
        },
    });
}
