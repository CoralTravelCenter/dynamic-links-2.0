import {
    assertResolvedSearchParams,
    ResolvedSearchRequestParams,
    SearchValidationMessages,
} from "../shared/domain/search";
import {fetchPackageArrivalLocations} from "./fetchPackageArrivalLocations";
import {fetchPackageAvailableDates} from "./fetchPackageAvailableDates";
import {fetchPackageAvailableNights} from "./fetchPackageAvailableNights";
import {fetchPackagePriceSearchEncrypt} from "./fetchPackagePriceSearchEncrypt";
import {buildPackageRedirectUrl} from "./buildPackageRedirectUrl";

const PACKAGE_VALIDATION_MESSAGES: SearchValidationMessages = {
    destination: "Destination names array cannot be empty",
    dates: "Dates must be a tuple with exactly 2 elements",
    nights: "Nights must be a positive number",
    passengers: "Passengers must be a non-empty array",
};

export async function getPackageRedirectUrl(
    params: ResolvedSearchRequestParams,
): Promise<string> {
    assertResolvedSearchParams(params, PACKAGE_VALIDATION_MESSAGES);

    const arrivalLocations = await fetchPackageArrivalLocations(params.destinationNames, "widget", params.run);
    const availableDates = await fetchPackageAvailableDates(arrivalLocations, params.run);
    const availableNights = await fetchPackageAvailableNights(arrivalLocations, availableDates, params.run);
    const encryptResponse = await fetchPackagePriceSearchEncrypt(
        arrivalLocations,
        availableDates,
        availableNights,
        params.dates,
        params.nights,
        params.filters,
        params.passengers,
        params.run,
    );

    return buildPackageRedirectUrl(encryptResponse.result ?? {});
}
