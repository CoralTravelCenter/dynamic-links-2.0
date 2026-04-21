import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import {SEARCH_DEFAULTS} from "../../constants";
import {extractLinkSearchParams, resolveLinkSearchDates} from "./linkSearchParams";

class MockHTMLAnchorElement {
    constructor(private readonly attributes: Record<string, string | null>) {
    }

    getAttribute(name: string): string | null {
        return this.attributes[name] ?? null;
    }
}

function createAnchor(attributes: Record<string, string | null>): HTMLAnchorElement {
    const AnchorCtor = globalThis.HTMLAnchorElement as unknown as new (
        attrs: Record<string, string | null>
    ) => HTMLAnchorElement;

    return new AnchorCtor(attributes);
}

describe("linkSearchParams", () => {
    const defaultPassengers = SEARCH_DEFAULTS.passengers.map((passenger) => ({...passenger}));

    beforeEach(() => {
        vi.stubGlobal(
            "HTMLAnchorElement",
            MockHTMLAnchorElement as unknown as typeof HTMLAnchorElement,
        );
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("extracts params with explicit period", () => {
        const target = createAnchor({
            "data-search-destination": "Турция, Анталия",
            "data-search-period": "[2026-05-01, 2026-05-10]",
            "data-search-nights": "9",
            "data-search-filter": "{'stars':['5stars'], price:'100000-200000'}",
        });

        const result = extractLinkSearchParams(target);

        expect(result).toEqual({
            destination: ["Турция", "Анталия"],
            period: ["2026-05-01", "2026-05-10"],
            nights: 9,
            passengers: defaultPassengers,
            filters: {
                stars: ["5stars"],
                price: "100000-200000",
            },
        });
    });

    it("extracts package example with flat filter attributes", () => {
        const target = createAnchor({
            "data-search-destination": "Египет",
            "data-search-depth-days": "21",
            "data-search-nights": "10",
            "data-search-filter-stars": "5",
            "data-search-filter-hotel-kinds": "special,boutique",
            "data-search-filter-meal-types": "all-inclusive,breakfast",
            "data-search-filter-price": "0-250000",
            "data-search-filter-concepts": "elite-service,coral-family-club",
            "data-search-filter-beach-distance": "250m",
            "data-search-filter-airport-distance": "30km",
            "data-search-filter-beach-types": "sand",
            "data-search-filter-water-entry": "sand",
            "data-search-filter-beach-ownership": "private",
            "data-search-filter-water-features": "slides,heated-pool",
            "data-search-filter-kids-features": "mini-club,kids-pool",
        });

        const result = extractLinkSearchParams(target);

        expect(result).toEqual({
            destination: ["Египет"],
            depth: 21,
            nights: 10,
            passengers: defaultPassengers,
            filters: {
                stars: ["5"],
                hotelKinds: ["special", "boutique"],
                mealTypes: ["all-inclusive", "breakfast"],
                price: "0-250000",
                concepts: ["elite-service", "coral-family-club"],
                beachDistance: ["250m"],
                airportDistance: ["30km"],
                beachTypes: ["beach-type-sand"],
                waterEntry: ["water-entry-sand"],
                beachOwnership: ["beach-ownership-private"],
                waterFeatures: ["slides", "heated-pool"],
                kidsFeatures: ["mini-club", "kids-pool"],
            },
        });
    });

    it("supports compact v2 period format", () => {
        const target = createAnchor({
            "data-search-destination": "Турция",
            "data-search-period": "2026-10-13..2026-10-26",
            "data-search-nights": "7",
            "data-search-filter-stars": "5,4",
        });

        const result = extractLinkSearchParams(target);

        expect(result).toEqual({
            destination: ["Турция"],
            period: ["2026-10-13", "2026-10-26"],
            nights: 7,
            passengers: defaultPassengers,
            filters: {
                stars: ["5", "4"],
            },
        });
    });

    it("merges canonical structured filters with legacy tag fallback", () => {
        const target = createAnchor({
            "data-search-destination": "Турция",
            "data-search-depth-days": "14",
            "data-search-filter-concepts": "deluxe",
            "data-search-filter-tags": "elite,privatebeach",
        });

        expect(extractLinkSearchParams(target).filters).toEqual({
            concepts: ["deluxe"],
            tags: ["elite", "privatebeach"],
        });
    });

    it("falls back to depth and default nights when period is missing", () => {
        const target = createAnchor({
            "data-search-destination": "Египет",
            "data-search-depth-days": "21",
            "data-search-nights": null,
            "data-search-filter": null,
        });

        const result = extractLinkSearchParams(target);

        expect(result).toEqual({
            destination: ["Египет"],
            depth: 21,
            nights: 7,
            passengers: defaultPassengers,
            filters: null,
        });
    });

    it("extracts custom passengers from data-search-passengers", () => {
        const target = createAnchor({
            "data-search-destination": "Турция",
            "data-search-period": "[2026-07-01, 2026-07-08]",
            "data-search-nights": "7",
            "data-search-passengers": JSON.stringify([
                {passengerType: 0, age: 35},
                {passengerType: 0, age: 33},
                {passengerType: 1, age: 8},
            ]),
        });

        expect(extractLinkSearchParams(target)).toEqual({
            destination: ["Турция"],
            period: ["2026-07-01", "2026-07-08"],
            nights: 7,
            passengers: [
                {passengerType: 0, age: 35},
                {passengerType: 0, age: 33},
                {passengerType: 1, age: 8},
            ],
            filters: null,
        });
    });

    it("supports legacy data-search-pearson alias", () => {
        const target = createAnchor({
            "data-search-destination": "ОАЭ",
            "data-search-period": "[2026-07-01, 2026-07-08]",
            "data-search-nights": "7",
            "data-search-pearson": JSON.stringify([
                {passengerType: 0, age: 29},
                {passengerType: 1, age: 6},
            ]),
        });

        expect(extractLinkSearchParams(target).passengers).toEqual([
            {passengerType: 0, age: 29},
            {passengerType: 1, age: 6},
        ]);
    });

    it("throws on invalid passengers JSON", () => {
        const target = createAnchor({
            "data-search-destination": "Турция",
            "data-search-period": "[2026-07-01, 2026-07-08]",
            "data-search-passengers": "[invalid-json",
        });

        expect(() => extractLinkSearchParams(target)).toThrow("Invalid JSON in data-search-passengers");
    });

    it("throws on invalid stars token", () => {
        const target = createAnchor({
            "data-search-destination": "Турция",
            "data-search-depth-days": "14",
            "data-search-filter-stars": "9",
        });

        expect(() => extractLinkSearchParams(target)).toThrow(
            "Invalid value(s) in data-search-filter-stars: 9",
        );
    });

    it("throws on invalid concept token", () => {
        const target = createAnchor({
            "data-search-destination": "Египет",
            "data-search-depth-days": "14",
            "data-search-filter-concepts": "vip-only",
        });

        expect(() => extractLinkSearchParams(target)).toThrow(
            "Invalid value(s) in data-search-filter-concepts: vip-only",
        );
    });

    it("throws on invalid price range format", () => {
        const target = createAnchor({
            "data-search-destination": "Египет",
            "data-search-depth-days": "14",
            "data-search-filter-price": "abc",
        });

        expect(() => extractLinkSearchParams(target)).toThrow(
            "Invalid range format in data-search-filter-price: abc",
        );
    });

    it("throws on reversed price range", () => {
        const target = createAnchor({
            "data-search-destination": "Египет",
            "data-search-depth-days": "14",
            "data-search-filter-price": "300000-100000",
        });

        expect(() => extractLinkSearchParams(target)).toThrow(
            "Invalid range in data-search-filter-price: min cannot be greater than max",
        );
    });

    it("throws on invalid airport distance token", () => {
        const target = createAnchor({
            "data-search-destination": "ОАЭ",
            "data-search-depth-days": "14",
            "data-search-filter-airport-distance": "120km",
        });

        expect(() => extractLinkSearchParams(target)).toThrow(
            "Invalid value(s) in data-search-filter-airport-distance: 120km",
        );
    });

    it("resolves dates from explicit period first", () => {
        expect(
            resolveLinkSearchDates({
                period: ["2026-06-01", "2026-06-08"],
                nights: 7,
            }),
        ).toEqual(["2026-06-01", "2026-06-08"]);
    });
});
