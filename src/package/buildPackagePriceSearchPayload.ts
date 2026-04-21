import {
    API_CONFIG,
} from "../constants";
import {
    ArrivalLocation,
    Passenger,
    ParsedFilters,
    ReservationType,
    SearchPeriod,
} from "../shared/domain/types";
import {
    PackageAvailableDatesResponse,
    PackageEncryptArrivalLocation,
    PackageAvailableNightsResponse,
    PackagePriceSearchEncryptPayload,
} from "../shared/api/types";
import {
    buildAdditionalFilters,
    buildDefaultPagingCriteria,
    buildDefaultRoomCriterias,
} from "../shared/domain/searchPayload";
import {buildDefaultDepartureLocations} from "../shared/domain/departureLocation";
import {
    PACKAGE_DATE_PICKER_MODE,
    PACKAGE_FLIGHT_TYPE,
} from "./buildPackageRequestPayloads";

interface BuildPackagePriceSearchPayloadParams {
    arrivalLocations: ArrivalLocation[];
    availableDatesResponse: PackageAvailableDatesResponse;
    availableNightsResponse: PackageAvailableNightsResponse;
    dates: string[];
    nights: number;
    filters: ParsedFilters;
    passengers: Passenger[];
}

function toPackageEncryptArrivalLocations(
    locations: ArrivalLocation[],
): PackageEncryptArrivalLocation[] {
    return locations.map((location) => ({
        id: location.id,
        type: location.type,
        ...(location.friendlyUrl ? {friendlyUrl: location.friendlyUrl} : {}),
    }));
}

export function resolvePackageBeginDates(params: Pick<
    BuildPackagePriceSearchPayloadParams,
    "availableDatesResponse" | "dates" | "nights"
>): SearchPeriod {
    if (params.dates.length === 2) {
        return [params.dates[0], params.dates[1]];
    }

    const availableDates = params.availableDatesResponse.result?.dates?.map((entry) => entry.date);
    if (availableDates?.length) {
        const firstDate = new Date(availableDates[0]);
        return [
            availableDates[0],
            new Date(firstDate.getTime() + params.nights * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        ];
    }

    const today = new Date();
    const start = new Date(today.setDate(today.getDate() + 14));
    const end = new Date(start.getTime() + params.nights * 24 * 60 * 60 * 1000);
    return [start.toISOString().slice(0, 10), end.toISOString().slice(0, 10)];
}

export function resolvePackageNightCriteria(params: Pick<
    BuildPackagePriceSearchPayloadParams,
    "availableNightsResponse" | "nights"
>) {
    const availableNightsList = params.availableNightsResponse.result?.nights ?? [];

    if (params.nights > 0) {
        return [{value: params.nights}];
    }

    if (availableNightsList.some((night) => night.value === 7)) {
        return [{value: 7}];
    }

    if (availableNightsList.length) {
        return [{value: availableNightsList[0].value}];
    }

    throw new Error("No valid nights found in API response");
}

export function buildPackagePriceSearchPayload(
    params: BuildPackagePriceSearchPayloadParams,
): PackagePriceSearchEncryptPayload {
    return {
        beginDates: resolvePackageBeginDates(params),
        arrivalLocations: toPackageEncryptArrivalLocations(params.arrivalLocations),
        departureLocations: buildDefaultDepartureLocations(),
        nights: resolvePackageNightCriteria(params),
        datePickerMode: PACKAGE_DATE_PICKER_MODE,
        roomCriterias: buildDefaultRoomCriterias(params.passengers),
        reservationType: ReservationType.Package,
        paging: buildDefaultPagingCriteria(),
        additionalFilters: buildAdditionalFilters(params.arrivalLocations, params.filters),
        imageSizes: [...API_CONFIG.DEFAULT_IMAGE_SIZES],
        flightType: PACKAGE_FLIGHT_TYPE,
    };
}
