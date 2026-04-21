import {describe, expect, it} from "vitest";
import {
    buildPackageArrivalLocationRequestPayload,
    buildPackageAvailableDatesRequestPayload,
    buildPackageAvailableNightsRequestPayload,
    PACKAGE_CALCULATE_AVAILABLE_NIGHT_RANGES,
    PACKAGE_FLIGHT_TYPE,
} from "./buildPackageRequestPayloads";

describe("buildPackageRequestPayloads", () => {
    it("builds arrival location request payload with default departure", () => {
        expect(buildPackageArrivalLocationRequestPayload("Турция")).toEqual({
            text: "Турция",
            departureLocations: [{
                id: "2671-5",
                name: "Москва",
                type: 5,
                friendlyUrl: "moskva",
            }],
        });
    });

    it("builds available dates request payload with default departure", () => {
        expect(
            buildPackageAvailableDatesRequestPayload([{id: "country-1", type: 0, name: "Турция"}]),
        ).toEqual({
            departureLocations: [{
                id: "2671-5",
                name: "Москва",
                type: 5,
                friendlyUrl: "moskva",
            }],
            arrivalLocations: [{id: "country-1", type: 0, name: "Турция"}],
        });
    });

    it("builds available nights request payload with package defaults", () => {
        const beginDates = [new Date("2026-08-01T00:00:00.000Z")];

        expect(
            buildPackageAvailableNightsRequestPayload(
                [{id: "country-1", type: 0, name: "Турция"}],
                beginDates,
            ),
        ).toEqual({
            flightType: PACKAGE_FLIGHT_TYPE,
            beginDates,
            calculateAvailableNightRanges: PACKAGE_CALCULATE_AVAILABLE_NIGHT_RANGES,
            departureLocations: [{
                id: "2671-5",
                name: "Москва",
                type: 5,
                friendlyUrl: "moskva",
            }],
            arrivalLocations: [{id: "country-1", type: 0, name: "Турция"}],
        });
    });
});
