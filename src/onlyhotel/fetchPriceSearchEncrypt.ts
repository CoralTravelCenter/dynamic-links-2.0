import {doRequestToServer, ONLY_HOTEL_ENDPOINTS} from "../api";
import {
    ArrivalLocation,
    ParsedFilters,
    Passenger,
    SearchPeriod,
} from "../shared/domain/types";
import {
    OnlyHotelPriceSearchEncryptPayload,
    OnlyHotelPriceSearchEncryptResponse,
} from "../shared/api/types";
import {logEncryptRequest, logEncryptResponse} from "../shared/api/logEncryptRequest";
import {dynamicLinksQueryConfig} from "../shared/query/config";
import {fetchDynamicLinksQuery} from "../shared/query/fetchQuery";
import {dynamicLinksQueryKeys} from "../shared/query/keys";
import {buildOnlyHotelPriceSearchPayload} from "./buildOnlyHotelPriceSearchPayload";

/**
 * Шифрует поисковый запрос для OnlyHotel:
 * - принимает уже разрешённые arrivalLocations
 * - принимает period как ['YYYY-MM-DD','YYYY-MM-DD']
 */
export async function fetchPriceSearchEncrypt(
    locations: ArrivalLocation[],
    dates: SearchPeriod,
    nights: number,
    filters: ParsedFilters,
    passengers: Passenger[],
): Promise<OnlyHotelPriceSearchEncryptResponse> {
    if (!Array.isArray(locations) || locations.length === 0) {
        throw new Error("locations array cannot be empty");
    }

    return fetchDynamicLinksQuery({
        queryKey: dynamicLinksQueryKeys.onlyHotelPriceSearchEncrypt({
            locations,
            dates,
            nights,
            filters,
            passengers,
        }),
        staleTime: dynamicLinksQueryConfig.encryptRequest.staleTime,
        gcTime: dynamicLinksQueryConfig.encryptRequest.gcTime,
        queryFn: async () => {
            const payload = buildOnlyHotelPriceSearchPayload({
                locations,
                dates,
                nights,
                filters,
                passengers,
            });

            logEncryptRequest("onlyhotel", ONLY_HOTEL_ENDPOINTS.PRICE_SEARCH_ENCRYPT, payload);

            const response = await doRequestToServer<OnlyHotelPriceSearchEncryptResponse, OnlyHotelPriceSearchEncryptPayload>(
                ONLY_HOTEL_ENDPOINTS.PRICE_SEARCH_ENCRYPT,
                payload,
            );

            logEncryptResponse("onlyhotel", ONLY_HOTEL_ENDPOINTS.PRICE_SEARCH_ENCRYPT, response);

            return response;
        },
    });
}
