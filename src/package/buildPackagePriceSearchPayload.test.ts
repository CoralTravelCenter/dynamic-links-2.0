import {describe, expect, it} from "vitest";
import {SEARCH_DEFAULTS} from "../constants";
import {
    buildPackagePriceSearchPayload,
    resolvePackageBeginDates,
    resolvePackageNightCriteria,
} from "./buildPackagePriceSearchPayload";

describe("buildPackagePriceSearchPayload", () => {
    it("resolves begin dates from explicit dates first", () => {
        const beginDates = resolvePackageBeginDates({
            dates: ["2026-08-01", "2026-08-09"],
            nights: 8,
            availableDatesResponse: {result: {dates: [{date: "2026-09-01"}]}},
        });

        expect(beginDates).toEqual([
            "2026-08-01",
            "2026-08-09",
        ]);
    });

    it("selects explicit nights before API fallback", () => {
        expect(
            resolvePackageNightCriteria({
                nights: 10,
                availableNightsResponse: {result: {nights: [{value: 7}, {value: 10}]}},
            }),
        ).toEqual([{value: 10}]);
    });

    it("builds full package payload", () => {
        const payload = buildPackagePriceSearchPayload({
            arrivalLocations: [{id: "country-1", type: 0, name: "Турция", friendlyUrl: "turtsiya"}],
            availableDatesResponse: {result: {dates: [{date: "2026-08-01"}]}},
            availableNightsResponse: {result: {nights: [{value: 7}]}},
            dates: ["2026-08-01", "2026-08-08"],
            nights: 7,
            passengers: SEARCH_DEFAULTS.passengers.map((passenger) => ({...passenger})),
            filters: {price: "0-150000"},
        });

        expect(payload.beginDates).toEqual(["2026-08-01", "2026-08-08"]);
        expect(payload.arrivalLocations).toEqual([{id: "country-1", type: 0, friendlyUrl: "turtsiya"}]);
        expect(payload.departureLocations[0].name).toBe("Москва");
        expect(payload.nights).toEqual([{value: 7}]);
        expect(payload.additionalFilters.map((filter) => filter.type)).toEqual([21, 4, 15]);
        expect(payload.flightType).toBe(2);
    });

    it("uses custom passengers in package encrypt payload", () => {
        const payload = buildPackagePriceSearchPayload({
            arrivalLocations: [{id: "country-1", type: 0, name: "Турция"}],
            availableDatesResponse: {result: {dates: [{date: "2026-08-01"}]}},
            availableNightsResponse: {result: {nights: [{value: 7}]}},
            dates: ["2026-08-01", "2026-08-08"],
            nights: 7,
            passengers: [
                {passengerType: 0, age: 34},
                {passengerType: 0, age: 31},
                {passengerType: 1, age: 6},
            ],
            filters: null,
        });

        expect(payload.roomCriterias[0].passengers).toEqual([
            {passengerType: 0, age: 34},
            {passengerType: 0, age: 31},
            {passengerType: 1, age: 6},
        ]);
    });
});
