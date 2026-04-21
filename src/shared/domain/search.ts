import {ParsedFilters, Passenger, SearchPeriod} from "./types";

export interface ResolvedSearchRequestParams {
    destinationNames: string[];
    dates: SearchPeriod;
    nights: number;
    filters: ParsedFilters;
    passengers: Passenger[];
}

export interface ExtractedSearchParams {
    destination: string[];
    filters: ParsedFilters;
    period?: SearchPeriod;
    depth?: number;
    nights: number;
    passengers: Passenger[];
}

export interface SearchValidationMessages {
    destination: string;
    dates: string;
    nights: string;
    passengers: string;
}

export function assertResolvedSearchParams(
    params: ResolvedSearchRequestParams,
    messages: SearchValidationMessages,
): void {
    if (!params.destinationNames.length) {
        throw new Error(messages.destination);
    }

    if (params.dates.length !== 2 || !params.dates[0] || !params.dates[1]) {
        throw new Error(messages.dates);
    }

    if (!Number.isFinite(params.nights) || params.nights <= 0) {
        throw new Error(messages.nights);
    }

    if (!Array.isArray(params.passengers) || params.passengers.length === 0) {
        throw new Error(messages.passengers);
    }
}
