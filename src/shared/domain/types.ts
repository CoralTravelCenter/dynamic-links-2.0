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
