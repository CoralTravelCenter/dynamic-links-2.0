import {afterEach, describe, expect, it, vi} from "vitest";
import {classifyFlightLists, fetchPriceSearchList} from "./client";
import {PriceSearchCriteria} from "./types";
import {findCandidates} from "../domain/search";
import {runSearch} from "../runtime/executeSearchStrategy";

const shared = {
    arrivalLocations: [{id: "978-7", type: 7}],
    additionalFilters: [{type: 21, values: [{id: "2", value: "2", parent: null}], providers: null}],
    nights: [{value: 7}], paging: {pageNumber: 1, pageSize: 20},
    roomCriterias: [{passengers: [{passengerType: 0, age: 20}]}],
};
const hotel: PriceSearchCriteria = {
    ...shared, reservationType: 2, beginDates: ["2027-01-13", "2027-01-20"], categories: [], imageSizes: [0],
};
const tour: PriceSearchCriteria = {
    ...shared, reservationType: 1, beginDates: ["2027-01-12", "2027-01-12"], flightType: 0,
    imageSizes: [4], datePickerMode: 0,
    departureLocations: [{id: "2671-5", type: 5, name: "Москва", friendlyUrl: "moskva"}],
};
const room = {roomKey: "room", mealKey: "meal", accommodationKey: "a",
    stopSale: false, isInstantConfirmation: false, passengers: [{passengerType: 0}]};
const offer = {
    offerId: "test", price: {amount: 170000, currency: "RUB"}, availability: 1,
    checkInDate: "2027-01-13", checkOutDate: "2027-01-20", stayNights: 7, rooms: [room],
};
const overnight = {...offer, stayNights: 6, checkOutDate: "2027-01-19",
    flight: {flightDate: "2027-01-12", returnFlightDate: "2027-01-19", tourDays: 7}};

function result(criteria: PriceSearchCriteria, offers?: unknown[]) {
    return {searchCriterias: criteria, availableSortTypes: [],
        products: offers && [{hotel: {id: "978"}, offers}]};
}

function respond(data: unknown, statusCode = 200) {
    const fetch = vi.fn(async (_url: string, _init: RequestInit) =>
        Response.json({meta: {statusCode}, result: data}));
    vi.stubGlobal("fetch", fetch);
    return fetch;
}

afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
});

describe("PriceSearchList", () => {
    it.each([[hotel, "OnlyHotelProduct"], [tour, "PackageTourHotelProduct"]] as const)(
        "recognizes completed empty searches for %s", async (criteria, product) => {
            const fetch = respond(result(criteria));
            expect(await fetchPriceSearchList(criteria)).toMatchObject({status: "empty"});
            const [url, init] = fetch.mock.calls[0];
            expect(url).toBe("/endpoints/" + product + "/PriceSearchList");
            expect(JSON.parse(String(init.body))).toEqual({
                searchCriterias: criteria, searchSource: 2, notIncludeFilters: true,
                getOnlyTopHotels: false, dontSearchTopHotels: true,
            });
        });

    it.each([{}, result(tour), {...result(hotel), products: null}, result(hotel, []),
        result(hotel, [{...offer, rooms: []}]), result(hotel, [{...offer, price: {}}])])(
        "rejects an incomplete or mismatched response %#", async data => {
            respond(data);
            await expect(fetchPriceSearchList(hotel)).rejects.toThrow();
        });

    it("never advances the search on a response for another destination or duration", async () => {
        for (const change of [
            {arrivalLocations: [{id: "7668-7", type: 7}]}, {nights: [{value: 10}]}, {flightType: 2 as const},
        ]) {
            respond(result({...tour, ...change}));
            await expect(fetchPriceSearchList(tour)).rejects.toThrow();
        }
    });

    it("counts one transport for duplicate probes and never reuses it on a later click", async () => {
        const fetch = respond(result(hotel, [offer]));
        for (let i = 1; i <= 2; i++) {
            await runSearch("widget", async run => {
                const list = await Promise.all([fetchPriceSearchList(hotel, run), fetchPriceSearchList(hotel, run)]);
                expect(list[0]).toBe(list[1]);
                expect(run.requestCount).toBe(1);
            });
            expect(fetch).toHaveBeenCalledTimes(i);
        }
    });

    it("checks prices and room requirements from the actual request", async () => {
        const criteria = {...tour, additionalFilters: [
            ...tour.additionalFilters,
            {type: 15, values: [{id: "", value: "170000-200000", parent: null}], providers: []},
        ]};
        respond(result(criteria, [overnight, {...overnight, price: {amount: 200000.01, currency: "RUB"}},
            {...overnight, rooms: [{...room, passengers: [{passengerType: 1, age: 5}]}]}]));
        expect(findCandidates(await fetchPriceSearchList(criteria))).toHaveLength(1);
    });

    it("keeps no flight pair separate from a supplier error", async () => {
        const lists = {departureFlights: [], returnFlights: []};
        expect(classifyFlightLists({meta: {statusCode: 200}, result: lists})).toBe("no-pair");
        expect(() => classifyFlightLists({meta: {statusCode: 200}, result: {}})).toThrow();
        expect(() => classifyFlightLists({meta: {statusCode: 500}, result: lists})).toThrow();
        respond(result(hotel), 503);
        await expect(fetchPriceSearchList(hotel)).rejects.toThrow();
    });

    it("keeps the offer and the exact search together for overnight flights", async () => {
        respond(result(tour, [overnight]));
        const found = await fetchPriceSearchList(tour);
        expect(found.status).toBe("found");
        expect(findCandidates(found)).toMatchObject([{hotelId: "978", offerId: "test",
            roomKey: "room", mealKey: "meal", accommodationKey: "a", amount: 170000,
            date: "2027-01-12", nights: 7, stayNights: 6, criteria: tour}]);
        respond(result(tour, [{...overnight, flight: {...overnight.flight, tourDays: 8,
            returnFlightDate: "2027-01-20"}}]));
        expect(findCandidates(await fetchPriceSearchList(tour))).toEqual([]);
    });

    it("excludes stop sales, respects instant, availability, stay and inclusive prices", async () => {
        respond(result(hotel, [offer, {...offer, offerId: "stop", rooms: [{...room, stopSale: true}]},
            {...offer, offerId: "unknown", availability: 0},
            {...offer, offerId: "high", price: {amount: 200000, currency: "RUB"}},
            {...offer, offerId: "wrong", checkOutDate: "2027-01-19", stayNights: 6}]));
        const found = await fetchPriceSearchList(hotel);
        expect(findCandidates(found, {price: [170000, 200000]}).map(x => x.offerId)).toEqual(["test", "high"]);
        expect(findCandidates(found, {price: [170001, 199999]})).toEqual([]);
        expect(findCandidates(found, {instant: true})).toEqual([]);
        expect(findCandidates(found, {available: false}).map(x => x.offerId)).toEqual(["test", "unknown", "high"]);
    });

    it("cancels a pending transport at the original deadline, without retrying", async () => {
        vi.useFakeTimers();
        let signal: AbortSignal | undefined;
        const fetch = vi.fn((_url, init) => {
            signal = init.signal;
            return new Promise(() => {});
        });
        vi.stubGlobal("fetch", fetch);
        const task = runSearch("widget", async run => {
            await new Promise(resolve => setTimeout(resolve, 9000));
            return fetchPriceSearchList(hotel, run);
        });
        const failed = expect(task).rejects.toThrow(/timed out/i);
        await vi.advanceTimersByTimeAsync(9999);
        expect(signal?.aborted).toBe(false);
        await vi.advanceTimersByTimeAsync(1);
        await failed;
        expect(signal?.aborted).toBe(true);
        expect(fetch).toHaveBeenCalledTimes(1);
    });
});
