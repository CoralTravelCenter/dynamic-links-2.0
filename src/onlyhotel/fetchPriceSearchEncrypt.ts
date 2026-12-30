import type {SearchRun} from "../shared/domain/types";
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
    run?: SearchRun,
): Promise<OnlyHotelPriceSearchEncryptResponse> {
    if (!Array.isArray(locations) || locations.length === 0) {
        throw new Error("locations array cannot be empty");
    }

    return fetchDynamicLinksQuery({
        run,
        queryKey: dynamicLinksQueryKeys.onlyHotelPriceSearchEncrypt({
            locations,
            dates,
            nights,
            filters,
            passengers,
        }),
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
                payload, "POST", {run},
            );

            logEncryptResponse("onlyhotel", ONLY_HOTEL_ENDPOINTS.PRICE_SEARCH_ENCRYPT, response);

            return response;
        },
    });
}
