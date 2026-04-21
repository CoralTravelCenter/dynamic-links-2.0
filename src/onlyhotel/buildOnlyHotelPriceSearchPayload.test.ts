import {describe, expect, it} from "vitest";
import {SEARCH_DEFAULTS} from "../constants";
import {buildOnlyHotelPriceSearchPayload} from "./buildOnlyHotelPriceSearchPayload";

describe("buildOnlyHotelPriceSearchPayload", () => {
    it("builds historical onlyhotel encrypt payload shape", () => {
        const payload = buildOnlyHotelPriceSearchPayload({
            locations: [{id: "hotel-1", type: 7, name: "Rixos"}],
            dates: ["2026-07-01", "2026-07-08"],
            nights: 7,
            passengers: SEARCH_DEFAULTS.passengers.map((passenger) => ({...passenger})),
            filters: {
                stars: ["5stars"],
                price: "100000-200000",
            },
        });

        expect(payload.beginDates).toEqual(["2026-07-01", "2026-07-08"]);
        expect(payload.arrivalLocations).toEqual([{id: "hotel-1", type: 7}]);
        expect(payload.nights).toEqual([{value: 7}]);
        expect(payload.roomCriterias[0].passengers).toHaveLength(2);
        expect(payload.paging).toEqual({
            pageNumber: 1,
            pageSize: 20,
            sortType: 0,
        });
        expect(payload.additionalFilters.map((filter) => filter.type)).toEqual([21, 2, 15]);
        expect(payload.imageSizes).toEqual([0]);
        expect(payload.categories).toEqual([]);
    });

    it("builds empty filters array when no filter attributes are provided", () => {
        const payload = buildOnlyHotelPriceSearchPayload({
            locations: [{id: "hotel-1", type: 7, name: "Rixos"}],
            dates: ["2026-07-01", "2026-07-08"],
            nights: 7,
            passengers: SEARCH_DEFAULTS.passengers.map((passenger) => ({...passenger})),
            filters: null,
        });

        expect(payload.additionalFilters.map((filter) => filter.type)).toEqual([21]);
    });

    it("adds geo baseline filter for country searches", () => {
        const payload = buildOnlyHotelPriceSearchPayload({
            locations: [{id: "country-1", type: 0, name: "Турция"}],
            dates: ["2026-07-01", "2026-07-08"],
            nights: 7,
            passengers: SEARCH_DEFAULTS.passengers.map((passenger) => ({...passenger})),
            filters: null,
        });

        expect(payload.additionalFilters).toEqual([
            {
                type: 21,
                values: [{id: "2", value: "2", parent: null}],
                providers: null,
            },
            {
                type: 4,
                values: [{id: "1-0", value: "1-0", parent: null}],
                providers: null,
            },
        ]);
    });

    it("uses custom passengers from search params", () => {
        const payload = buildOnlyHotelPriceSearchPayload({
            locations: [{id: "hotel-1", type: 7, name: "Rixos"}],
            dates: ["2026-07-01", "2026-07-08"],
            nights: 7,
            passengers: [
                {passengerType: 0, age: 35},
                {passengerType: 0, age: 33},
                {passengerType: 1, age: 8},
            ],
            filters: null,
        });

        expect(payload.roomCriterias[0].passengers).toEqual([
            {passengerType: 0, age: 35},
            {passengerType: 0, age: 33},
            {passengerType: 1, age: 8},
        ]);
    });

    it("preserves friendlyUrl in onlyhotel encrypt arrival locations", () => {
        const payload = buildOnlyHotelPriceSearchPayload({
            locations: [{id: "12-0", type: 0, name: "Египет", friendlyUrl: "egipet"}],
            dates: ["2026-07-01", "2026-07-08"],
            nights: 7,
            passengers: SEARCH_DEFAULTS.passengers.map((passenger) => ({...passenger})),
            filters: null,
        });

        expect(payload.arrivalLocations).toEqual([
            {id: "12-0", type: 0, friendlyUrl: "egipet"},
        ]);
    });
});
