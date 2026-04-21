import {
    PackageArrivalLocationRequestPayload,
    PackageAvailableDatesRequestPayload,
    PackageAvailableNightsRequestPayload,
} from "../shared/api/types";
import {ArrivalLocation} from "../shared/domain/types";
import {buildDefaultDepartureLocations} from "../shared/domain/departureLocation";

export const PACKAGE_FLIGHT_TYPE = 2 as const;
export const PACKAGE_DATE_PICKER_MODE = 0 as const;
export const PACKAGE_CALCULATE_AVAILABLE_NIGHT_RANGES = true as const;

export function buildPackageArrivalLocationRequestPayload(
    text: string,
): PackageArrivalLocationRequestPayload {
    return {
        departureLocations: buildDefaultDepartureLocations(),
        text,
    };
}

export function buildPackageAvailableDatesRequestPayload(
    arrivalLocations: ArrivalLocation[],
): PackageAvailableDatesRequestPayload {
    return {
        departureLocations: buildDefaultDepartureLocations(),
        arrivalLocations,
    };
}

export function buildPackageAvailableNightsRequestPayload(
    arrivalLocations: ArrivalLocation[],
    beginDates: Date[],
): PackageAvailableNightsRequestPayload {
    return {
        flightType: PACKAGE_FLIGHT_TYPE,
        beginDates,
        calculateAvailableNightRanges: PACKAGE_CALCULATE_AVAILABLE_NIGHT_RANGES,
        departureLocations: buildDefaultDepartureLocations(),
        arrivalLocations,
    };
}
