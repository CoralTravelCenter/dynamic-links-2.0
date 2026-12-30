export type HttpMethod = "GET" | "POST";

export interface B2CApiEndpoint {
    method: HttpMethod;
    path: string;
}

const B2C_ENDPOINT_PREFIX = "/endpoints";

export const ONLY_HOTEL_ENDPOINTS = {
    PRICE_SEARCH_LIST: {
        method: "POST",
        path: "/OnlyHotelProduct/PriceSearchList",
    },
    LIST_ARRIVAL_LOCATIONS: {
        method: "POST",
        path: "/OnlyHotelProduct/ListArrivalLocations",
    },
    PRICE_SEARCH_ENCRYPT: {
        method: "POST",
        path: "/OnlyHotelProduct/PriceSearchEncrypt",
    },
} as const satisfies Record<string, B2CApiEndpoint>;

export const PACKAGE_ENDPOINTS = {
    PRICE_SEARCH_LIST: {
        method: "POST",
        path: "/PackageTourHotelProduct/PriceSearchList",
    },
    LIST_ARRIVAL_LOCATIONS: {
        method: "POST",
        path: "/PackageTourHotelProduct/ListArrivalLocations",
    },
    LIST_AVAILABLE_DATES: {
        method: "POST",
        path: "/PackageTourHotelProduct/ListAvailableDates",
    },
    LIST_AVAILABLE_NIGHTS: {
        method: "POST",
        path: "/PackageTourHotelProduct/ListAvailableNights",
    },
    PRICE_SEARCH_ENCRYPT: {
        method: "POST",
        path: "/PackageTourHotelProduct/PriceSearchEncrypt",
    },
} as const satisfies Record<string, B2CApiEndpoint>;

export function resolveB2CEndpointUrl(endpoint: B2CApiEndpoint): string {
    return `${B2C_ENDPOINT_PREFIX}${endpoint.path}`;
}
