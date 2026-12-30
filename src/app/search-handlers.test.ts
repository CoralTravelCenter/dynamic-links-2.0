import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import {getDynamicLinkSearchStrategy} from "./search-strategies";
import {executeSearchStrategy} from "../shared/runtime/executeSearchStrategy";
import {getDynamicLinksQueryClient} from "../shared/query/client";

class MemorySessionStorage {
    private readonly store = new Map<string, string>();

    getItem(key: string): string | null {
        return this.store.get(key) ?? null;
    }

    setItem(key: string, value: string): void {
        this.store.set(key, value);
    }

    removeItem(key: string): void {
        this.store.delete(key);
    }
}

class MockHTMLAnchorElement {
    readonly textContent: string | null;

    constructor(
        private readonly attributes: Record<string, string | null>,
        textContent = "Подобрать тур",
    ) {
        this.textContent = textContent;
    }

    getAttribute(name: string): string | null {
        return this.attributes[name] ?? null;
    }
}

function createAnchor(
    attributes: Record<string, string | null>,
    textContent?: string,
): HTMLAnchorElement {
    const AnchorCtor = globalThis.HTMLAnchorElement as unknown as new (
        attrs: Record<string, string | null>,
        text: string | undefined,
    ) => HTMLAnchorElement;

    return new AnchorCtor(attributes, textContent);
}

function createJsonResponse(payload: unknown): Response {
    return {
        ok: true,
        status: 200,
        statusText: "OK",
        json: async () => payload,
    } as Response;
}

function createErrorResponse(status: number, statusText: string): Response {
    return {
        ok: false,
        status,
        statusText,
        json: async () => ({}),
    } as Response;
}

function parseRequestBody(fetchMock: ReturnType<typeof vi.fn>, index: number): unknown {
    const requestInit = fetchMock.mock.calls[index]?.[1] as RequestInit | undefined;
    const rawBody = requestInit?.body;

    if (typeof rawBody !== "string") {
        return null;
    }

    return JSON.parse(rawBody);
}

describe("dynamic link search strategies", () => {
    beforeEach(() => {
        getDynamicLinksQueryClient().clear();

        vi.stubGlobal(
            "HTMLAnchorElement",
            MockHTMLAnchorElement as unknown as typeof HTMLAnchorElement,
        );

        vi.stubGlobal("window", {
            location: {origin: "https://www.coral.ru"},
            open: vi.fn(),
            sessionStorage: new MemorySessionStorage(),
            setTimeout: globalThis.setTimeout.bind(globalThis),
            clearTimeout: globalThis.clearTimeout.bind(globalThis),
        } as unknown as Window);
    });

    afterEach(() => {
        getDynamicLinksQueryClient().clear();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it("executes onlyhotel strategy end-to-end with mocked API", async () => {
        const fetchMock = vi.fn()
            .mockResolvedValueOnce(createJsonResponse({
                result: {
                    locations: [{id: "country-1", type: 0, name: "Турция", friendlyUrl: "turtsiya"}],
                },
            }))
            .mockResolvedValueOnce(createJsonResponse({
                result: {
                    redirectionUrl: "https://www.coral.ru/search",
                    queryParam: "encoded=onlyhotel",
                },
            }));

        vi.stubGlobal("fetch", fetchMock);

        const target = createAnchor({
            "data-search-destination": "Турция",
            "data-search-period": "2026-08-01..2026-08-08",
            "data-search-nights": "7",
            "data-search-filter-stars": "5",
        });

        const strategy = getDynamicLinkSearchStrategy("onlyhotel");

        expect(strategy).not.toBeNull();
        if (!strategy) {
            throw new Error("Onlyhotel strategy is not registered");
        }

        await executeSearchStrategy(target, strategy);

        expect(fetchMock).toHaveBeenCalledTimes(2);
        expect(fetchMock.mock.calls[0]?.[0]).toBe("/endpoints/OnlyHotelProduct/ListArrivalLocations");
        expect(fetchMock.mock.calls[1]?.[0]).toBe("/endpoints/OnlyHotelProduct/PriceSearchEncrypt");

        expect(parseRequestBody(fetchMock, 0)).toEqual({text: "Турция"});
        expect(parseRequestBody(fetchMock, 1)).toMatchObject({
            beginDates: ["2026-08-01", "2026-08-08"],
            arrivalLocations: [{id: "country-1", type: 0}],
            nights: [{value: 7}],
        });
        expect(
            (parseRequestBody(fetchMock, 1) as {additionalFilters: Array<{type: number}>})
                .additionalFilters
                .map((filter) => filter.type),
        ).toEqual([21, 4, 2]);

        expect(window.open).toHaveBeenCalledWith(
            "https://www.coral.ru/search?encoded=onlyhotel&p=2&w=0&s=0",
            "_blank",
            "noopener,noreferrer",
        );
    });

    it("executes package strategy end-to-end with mocked API", async () => {
        const fetchMock = vi.fn()
            .mockResolvedValueOnce(createJsonResponse({
                result: {
                    locations: [{id: "country-1", type: 0, name: "Турция", friendlyUrl: "turtsiya"}],
                },
            }))
            .mockResolvedValueOnce(createJsonResponse({
                result: {
                    dates: [{date: "2026-08-01"}],
                },
            }))
            .mockResolvedValueOnce(createJsonResponse({
                result: {
                    nights: [{value: 7}],
                },
            }))
            .mockResolvedValueOnce(createJsonResponse({
                result: {
                    redirectionUrl: "https://www.coral.ru/search",
                    redirectionUrlWithQueryParam: "https://www.coral.ru/search?encoded=package",
                    queryParam: "encoded=package",
                },
            }));

        vi.stubGlobal("fetch", fetchMock);

        const target = createAnchor({
            "data-search-destination": "Турция",
            "data-search-period": "2026-08-01..2026-08-08",
            "data-search-nights": "7",
            "data-search-filter-price": "0-150000",
        });

        const strategy = getDynamicLinkSearchStrategy("package");

        expect(strategy).not.toBeNull();
        if (!strategy) {
            throw new Error("Package strategy is not registered");
        }

        await executeSearchStrategy(target, strategy);

        expect(fetchMock).toHaveBeenCalledTimes(4);
        expect(fetchMock.mock.calls[0]?.[0]).toBe("/endpoints/PackageTourHotelProduct/ListArrivalLocations");
        expect(fetchMock.mock.calls[1]?.[0]).toBe("/endpoints/PackageTourHotelProduct/ListAvailableDates");
        expect(fetchMock.mock.calls[2]?.[0]).toBe("/endpoints/PackageTourHotelProduct/ListAvailableNights");
        expect(fetchMock.mock.calls[3]?.[0]).toBe("/endpoints/PackageTourHotelProduct/PriceSearchEncrypt");

        expect(parseRequestBody(fetchMock, 0)).toMatchObject({
            text: "Турция",
            departureLocations: [{id: "2671-5", name: "Москва", type: 5, friendlyUrl: "moskva"}],
        });
        expect(parseRequestBody(fetchMock, 1)).toMatchObject({
            departureLocations: [{id: "2671-5", name: "Москва", type: 5, friendlyUrl: "moskva"}],
            arrivalLocations: [{id: "country-1", type: 0, name: "Турция", friendlyUrl: "turtsiya"}],
        });
        expect(parseRequestBody(fetchMock, 2)).toMatchObject({
            flightType: 2,
            calculateAvailableNightRanges: true,
            departureLocations: [{id: "2671-5", name: "Москва", type: 5, friendlyUrl: "moskva"}],
        });
        expect(parseRequestBody(fetchMock, 3)).toMatchObject({
            beginDates: ["2026-08-01", "2026-08-08"],
            arrivalLocations: [{id: "country-1", type: 0, friendlyUrl: "turtsiya"}],
            flightType: 2,
        });
        expect(
            (parseRequestBody(fetchMock, 3) as {additionalFilters: Array<{type: number}>})
                .additionalFilters
                .map((filter) => filter.type),
        ).toEqual([21, 4, 15]);

        expect(window.open).toHaveBeenCalledWith(
            "https://www.coral.ru/search?encoded=package&p=1&w=0&s=0&ws=10",
            "_blank",
            "noopener,noreferrer",
        );
    });

    it("executes package strategy with multiple hotels", async () => {
        const fetchMock = vi.fn()
            .mockResolvedValueOnce(createJsonResponse({
                result: {
                    locations: [
                        {
                            id: "101-7",
                            type: 7,
                            name: "RIXOS PREMIUM BELEK",
                            friendlyUrl: "rixos-premium-belek",
                            parent: {
                                id: "1-0",
                                type: 0,
                                name: "Турция",
                                countryId: "1",
                            },
                        },
                    ],
                },
            }))
            .mockResolvedValueOnce(createJsonResponse({
                result: {
                    locations: [
                        {
                            id: "202-7",
                            type: 7,
                            name: "JAZ AQUAMARINE",
                            friendlyUrl: "jaz-aquamarine",
                            parent: {
                                id: "12-0",
                                type: 0,
                                name: "Египет",
                                countryId: "12",
                            },
                        },
                    ],
                },
            }))
            .mockResolvedValueOnce(createJsonResponse({
                result: {
                    dates: [{date: "2026-09-01"}],
                },
            }))
            .mockResolvedValueOnce(createJsonResponse({
                result: {
                    nights: [{value: 7}],
                },
            }))
            .mockResolvedValueOnce(createJsonResponse({
                result: {
                    redirectionUrl: "https://www.coral.ru/search",
                    redirectionUrlWithQueryParam: "https://www.coral.ru/search?encoded=multi-hotel-package",
                    queryParam: "encoded=multi-hotel-package",
                },
            }));

        vi.stubGlobal("fetch", fetchMock);

        const target = createAnchor({
            "data-search-destination": "RIXOS PREMIUM BELEK,JAZ AQUAMARINE",
            "data-search-period": "2026-09-01..2026-09-08",
            "data-search-nights": "7",
        });

        const strategy = getDynamicLinkSearchStrategy("package");

        expect(strategy).not.toBeNull();
        if (!strategy) {
            throw new Error("Package strategy is not registered");
        }

        await executeSearchStrategy(target, strategy);

        expect(fetchMock).toHaveBeenCalledTimes(5);
        expect(parseRequestBody(fetchMock, 0)).toMatchObject({
            text: "RIXOS PREMIUM BELEK",
        });
        expect(parseRequestBody(fetchMock, 1)).toMatchObject({
            text: "JAZ AQUAMARINE",
        });
        expect(parseRequestBody(fetchMock, 2)).toMatchObject({
            arrivalLocations: [
                {id: "101", type: 7, friendlyUrl: "rixos-premium-belek"},
                {id: "202", type: 7, friendlyUrl: "jaz-aquamarine"},
            ],
        });
        expect(parseRequestBody(fetchMock, 4)).toMatchObject({
            arrivalLocations: [
                {id: "101", type: 7, friendlyUrl: "rixos-premium-belek"},
                {id: "202", type: 7, friendlyUrl: "jaz-aquamarine"},
            ],
        });
        expect(
            (parseRequestBody(fetchMock, 4) as {additionalFilters: Array<{type: number}>})
                .additionalFilters
                .map((filter) => filter.type),
        ).toEqual([21]);

        expect(window.open).toHaveBeenCalledWith(
            "https://www.coral.ru/search?encoded=multi-hotel-package&p=1&w=0&s=0&ws=10",
            "_blank",
            "noopener,noreferrer",
        );
    });

    it("reuses only the directory and gets a new encrypted URL per click", async () => {
        const fetchMock = vi.fn()
            .mockResolvedValueOnce(createJsonResponse({
                result: {
                    locations: [{id: "country-1", type: 0, name: "Турция", friendlyUrl: "turtsiya"}],
                },
            }))
            .mockResolvedValueOnce(createJsonResponse({
                result: {
                    redirectionUrl: "https://www.coral.ru/search",
                    queryParam: "encoded=onlyhotel",
                },
            }))
            .mockResolvedValueOnce(createJsonResponse({
                result: {redirectionUrl: "https://www.coral.ru/search", queryParam: "encoded=fresh"},
            }));

        vi.stubGlobal("fetch", fetchMock);

        const target = createAnchor({
            "data-search-destination": "Турция",
            "data-search-period": "2026-08-01..2026-08-08",
            "data-search-nights": "7",
        });

        const strategy = getDynamicLinkSearchStrategy("onlyhotel");
        if (!strategy) {
            throw new Error("Onlyhotel strategy is not registered");
        }

        await executeSearchStrategy(target, strategy);
        await executeSearchStrategy(target, strategy);

        expect(fetchMock).toHaveBeenCalledTimes(3);
        expect(window.open).toHaveBeenLastCalledWith(expect.stringContaining("encoded=fresh"), "_blank", "noopener,noreferrer");
        expect(window.open).toHaveBeenCalledTimes(2);
    });

    it("restores persisted arrival locations after query client reset", async () => {
        const fetchMock = vi.fn()
            .mockResolvedValueOnce(createJsonResponse({
                result: {
                    locations: [{id: "country-1", type: 0, name: "Турция", friendlyUrl: "turtsiya"}],
                },
            }))
            .mockResolvedValueOnce(createJsonResponse({
                result: {
                    redirectionUrl: "https://www.coral.ru/search",
                    queryParam: "encoded=onlyhotel-first",
                },
            }))
            .mockResolvedValueOnce(createJsonResponse({
                result: {
                    redirectionUrl: "https://www.coral.ru/search",
                    queryParam: "encoded=onlyhotel-second",
                },
            }));

        vi.stubGlobal("fetch", fetchMock);

        const target = createAnchor({
            "data-search-destination": "Турция",
            "data-search-period": "2026-08-01..2026-08-08",
            "data-search-nights": "7",
        });

        const strategy = getDynamicLinkSearchStrategy("onlyhotel");
        if (!strategy) {
            throw new Error("Onlyhotel strategy is not registered");
        }

        await executeSearchStrategy(target, strategy);
        getDynamicLinksQueryClient().clear();
        await executeSearchStrategy(target, strategy);

        expect(fetchMock).toHaveBeenCalledTimes(3);
        expect(fetchMock.mock.calls[2]?.[0]).toBe("/endpoints/OnlyHotelProduct/PriceSearchEncrypt");
        expect(window.open).toHaveBeenCalledTimes(2);
    });

    it("does not reuse cache for different onlyhotel destinations", async () => {
        const fetchMock = vi.fn()
            .mockResolvedValueOnce(createJsonResponse({
                result: {
                    locations: [{id: "country-1", type: 0, name: "Турция", friendlyUrl: "turtsiya"}],
                },
            }))
            .mockResolvedValueOnce(createJsonResponse({
                result: {
                    redirectionUrl: "https://www.coral.ru/search",
                    queryParam: "encoded=turkey",
                },
            }))
            .mockResolvedValueOnce(createJsonResponse({
                result: {
                    locations: [{id: "country-2", type: 0, name: "Египет", friendlyUrl: "egipet"}],
                },
            }))
            .mockResolvedValueOnce(createJsonResponse({
                result: {
                    redirectionUrl: "https://www.coral.ru/search",
                    queryParam: "encoded=egypt",
                },
            }));

        vi.stubGlobal("fetch", fetchMock);

        const strategy = getDynamicLinkSearchStrategy("onlyhotel");
        if (!strategy) {
            throw new Error("Onlyhotel strategy is not registered");
        }

        await executeSearchStrategy(createAnchor({
            "data-search-destination": "Турция",
            "data-search-period": "2026-08-01..2026-08-08",
            "data-search-nights": "7",
        }), strategy);

        await executeSearchStrategy(createAnchor({
            "data-search-destination": "Египет",
            "data-search-period": "2026-08-01..2026-08-08",
            "data-search-nights": "7",
        }), strategy);

        expect(fetchMock).toHaveBeenCalledTimes(4);
        expect(parseRequestBody(fetchMock, 0)).toEqual({text: "Турция"});
        expect(parseRequestBody(fetchMock, 2)).toEqual({text: "Египет"});
    });

    it("wraps missing attributes into DynamicLinksError and does not open window", async () => {
        const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

        const target = createAnchor({
            "data-search-period": "2026-08-01..2026-08-08",
            "data-search-nights": "7",
        });

        const strategy = getDynamicLinkSearchStrategy("onlyhotel");
        if (!strategy) {
            throw new Error("Onlyhotel strategy is not registered");
        }

        await expect(executeSearchStrategy(target, strategy)).rejects.toMatchObject({
            name: "DynamicLinksError",
            code: "DL_RUNTIME_ERROR",
            message: expect.stringContaining("data-search-destination"),
            context: {
                scope: "onlyhotel",
                action: "execute-search-strategy",
                searchType: "onlyhotel",
            },
        });

        expect(window.open).not.toHaveBeenCalled();
        expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
    });

    it("wraps API http errors into DynamicLinksError and does not open window", async () => {
        const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
        const fetchMock = vi.fn()
            .mockResolvedValueOnce(createErrorResponse(500, "Internal Server Error"));

        vi.stubGlobal("fetch", fetchMock);

        const target = createAnchor({
            "data-search-destination": "Турция",
            "data-search-period": "2026-08-01..2026-08-08",
            "data-search-nights": "7",
        });

        const strategy = getDynamicLinkSearchStrategy("onlyhotel");
        if (!strategy) {
            throw new Error("Onlyhotel strategy is not registered");
        }

        const error = await executeSearchStrategy(target, strategy).catch((caughtError) => caughtError);

        expect(error).toMatchObject({
            name: "DynamicLinksError",
            code: "DL_RUNTIME_ERROR",
            context: {
                scope: "onlyhotel",
                action: "execute-search-strategy",
                searchType: "onlyhotel",
            },
        });
        expect((error as Error).message).toContain("/endpoints/OnlyHotelProduct/ListArrivalLocations");

        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(window.open).not.toHaveBeenCalled();
        expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
    });
});
