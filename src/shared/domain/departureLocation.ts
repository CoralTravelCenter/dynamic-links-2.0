import {
    DEFAULT_DEPARTURE,
    DEFAULT_DEPARTURE_FRIENDLY,
    DEFAULT_DEPARTURE_ID,
} from "../../constants";
import {DepartureLocation, LocationType} from "./types";

export function buildDefaultDepartureLocation(): DepartureLocation {
    return {
        id: DEFAULT_DEPARTURE_ID,
        name: DEFAULT_DEPARTURE,
        type: LocationType.Departure,
        friendlyUrl: DEFAULT_DEPARTURE_FRIENDLY,
    };
}

export function buildDefaultDepartureLocations(): DepartureLocation[] {
    return [buildDefaultDepartureLocation()];
}
