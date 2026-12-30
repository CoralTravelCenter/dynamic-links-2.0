import {
    assertResolvedSearchParams,
    ResolvedSearchRequestParams,
    SearchValidationMessages,
} from "../shared/domain/search";
import {fetchOnlyHotelLocations} from "./fetchOnlyHotelArrivalLocations";
import {fetchPriceSearchEncrypt} from "./fetchPriceSearchEncrypt";
import {buildOnlyHotelRedirectUrl} from "./buildOnlyHotelRedirectUrl";

const ONLY_HOTEL_VALIDATION_MESSAGES: SearchValidationMessages = {
    destination: "hotelNames array cannot be empty",
    dates: "dates must be a tuple ['YYYY-MM-DD','YYYY-MM-DD']",
    nights: "nights must be a positive number",
    passengers: "passengers must be a non-empty array",
};

export async function getOnlyHotelRedirectUrl(
    params: ResolvedSearchRequestParams,
): Promise<string> {
    assertResolvedSearchParams(params, ONLY_HOTEL_VALIDATION_MESSAGES);

    const locations = await fetchOnlyHotelLocations(params.destinationNames, "widget", params.run);
    const encryptResponse = await fetchPriceSearchEncrypt(
        locations,
        params.dates,
        params.nights,
        params.filters,
        params.passengers,
        params.run,
    );

    return buildOnlyHotelRedirectUrl(encryptResponse.result ?? {});
}
