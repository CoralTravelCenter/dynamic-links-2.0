export type ISODateString =
    `${number}${number}${number}${number}-${number}${number}-${number}${number}`;

export type SearchPeriod = [string, string];

export enum LocationType {
    Country = 0,
    Departure = 5,
    Hotel = 7,
}

export enum ReservationType {
    Package = 1,
    OnlyHotel = 2,
}

export enum SortType {
    Default = 0,
}

export interface ParentLocation {
    id: string;
    type: number;
    name: string;
    countryId?: string;
}

export interface ArrivalLocation {
    id: string;
    type: number;
    name: string;
    friendlyUrl?: string;
    parent?: ParentLocation;
    children?: ArrivalLocation[] | unknown[];
    isCurrent?: boolean;
}

export interface DepartureLocation {
    id: string;
    type: number;
    name: string;
    friendlyUrl: string;
}

export interface Passenger {
    passengerType: number;
    age: number;
    birthDate?: string;
}

export interface RoomCriteria {
    passengers: Passenger[];
}

export interface ArrivalLocationCriteria {
    id: string;
    type: number;
}

export interface NightCriteria {
    value: number;
}

export interface PagingCriteria {
    hasPreviousPage?: boolean;
    hasNextPage?: boolean;
    pageNumber: number;
    pageSize: number;
    sortType?: number;
}

export interface FilterValue {
    id: string;
    value: string;
    parent: string | null;
    providers?: string[];
}

export interface Filter {
    type: number;
    values: FilterValue[];
    providers: string[] | null;
    parent?: FilterValue[];
}

export type ParsedFilters = Record<string, unknown> | { raw: string } | null;

export interface BaseSearchParams {
    destination: string[];
    filters: ParsedFilters;
    period?: SearchPeriod;
    depth?: number;
    nights: number;
    passengers: Passenger[];
}

export type OnlyHotelSearchParams = BaseSearchParams;
export type PackageSearchParams = BaseSearchParams;

export const isCountryLocation = (location: ArrivalLocation): boolean =>
    location.type === LocationType.Country;

export const isHotelLocation = (location: ArrivalLocation): boolean =>
    location.type === LocationType.Hotel;

export type Product = "package" | "onlyhotel";
export type DestinationKind = "hotel" | "to" | "widget";
export interface SearchWindow {
    mode: "relative" | "fixed" | "additional";
    start: string;
    end: string;
    window: number;
}

export interface SearchPeriodInput {
    period?: SearchPeriod;
    depth?: number;
    window?: number;
}

export interface OfferConstraints {
    available?: boolean;
    instant?: boolean;
    price?: readonly [number, number];
}

interface CommonConditions extends SearchPeriodInput, OfferConstraints {
    destinations: string[];
    destinationKind: Exclude<DestinationKind, "widget">;
    passengers: Passenger[];
    filters: Filter[];
    sort?: "price" | "rating" | "popularity";
    dynamicValues: string[];
}

export type SearchConditions = CommonConditions & (
    | {product: "package"; departure: DepartureLocation; flight: "auto" | "charter" | "all"; nights: number[]}
    | {product: "onlyhotel"; departure?: never; flight?: never; nights: [number]; price?: never}
);

export interface SearchRun {
    readonly id: symbol;
    readonly source: "widget" | "redirect";
    readonly today: string;
    readonly deadline: number;
    readonly signal: AbortSignal;
    readonly tags: URLSearchParams;
    readonly requests: Map<string, Promise<unknown>>;
    requestCount: number;
}
