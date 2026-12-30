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

export function resolveDeparture(
    input = "moscow", cities: DepartureLocation[] = buildDefaultDepartureLocations(),
): DepartureLocation {
    const name = input.trim().toLowerCase();
    const matches = cities.filter(city => city.type === LocationType.Departure && (
        city.name.toLowerCase() === name || city.friendlyUrl.toLowerCase() === name ||
        (name === "moscow" && city.id === DEFAULT_DEPARTURE_ID)
    ));
    if (matches.length !== 1) throw new Error("Unknown or ambiguous departure city");
    return matches[0];
}
