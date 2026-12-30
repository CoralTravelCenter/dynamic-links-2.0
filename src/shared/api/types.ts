import {
    type ArrivalLocation,
    type DepartureLocation,
    type Filter,
    type ISODateString,
    type NightCriteria,
    type PagingCriteria,
    type RoomCriteria,
    type SearchPeriod,
    ReservationType,
} from "../domain/types";

export enum MessageType {
    Info = 0,
    Warning = 1,
    Error = 2,
}

export enum ProviderCode {
    Unknown = 0,
}

export interface ApiMessage {
    type: MessageType | number;
    message: string;
    messageCode?: string;
    provider?: ProviderCode | number;
}

export interface ApiMeta {
    responseDateTime?: string;
    elapsedTime?: string;
    statusCode?: number;
    correlation?: string;
    multiLanguageEnabled?: boolean;
    redirectionUrl?: string;
    returnCallbackUrl?: string;
    oldUrl?: string;
    redirectionLanguageCode?: string;
    messages?: ApiMessage[];
}

export interface ApiResponse<TResult> {
    result: TResult;
    meta?: ApiMeta;
}

export interface RedirectionResult {
    redirectionUrl: string;
    queryParam: string;
    redirectionUrlWithQueryParam?: string;
}

export interface OnlyHotelArrivalLocationRequestPayload {
    text: string;
}

export interface PackageArrivalLocationRequestPayload {
    departureLocations: DepartureLocation[];
    text: string;
}

export interface PackageAvailableDatesRequestPayload {
    departureLocations: DepartureLocation[];
    arrivalLocations: ArrivalLocation[];
}

export interface PackageAvailableNightsRequestPayload {
    flightType: number;
    beginDates: Date[];
    calculateAvailableNightRanges: boolean;
    departureLocations: DepartureLocation[];
    arrivalLocations: ArrivalLocation[];
}

type ArrivalLocationsResult = { locations: ArrivalLocation[] };

export type OnlyHotelArrivalLocationResponse = ApiResponse<ArrivalLocationsResult>;
export type PackageArrivalLocationResponse = ApiResponse<ArrivalLocationsResult>;

export interface PackageAvailableDate {
    date: ISODateString | string;
}

export interface PackageAvailableDatesResponse
    extends ApiResponse<{ dates: PackageAvailableDate[] }> {
}

export interface PackageAvailableNight {
    value: number;
}

export interface PackageAvailableNightsResponse
    extends ApiResponse<{ nights: PackageAvailableNight[] }> {
}

export interface OnlyHotelPriceSearchEncryptPayload {
    reservationType: ReservationType.OnlyHotel | 2;
    beginDates: SearchPeriod;
    nights: NightCriteria[];
    roomCriterias: RoomCriteria[];
    paging: PagingCriteria;
    imageSizes: number[];
    categories: unknown[];
    additionalFilters: Filter[];
    arrivalLocations: OnlyHotelEncryptArrivalLocation[];
}

export interface OnlyHotelPriceSearchEncryptResponse
    extends ApiResponse<RedirectionResult> {
}

export interface PackageEncryptArrivalLocation {
    id: string;
    type: number;
    friendlyUrl?: string;
}

export interface OnlyHotelEncryptArrivalLocation {
    id: string;
    type: number;
    friendlyUrl?: string;
}

export interface PackagePriceSearchEncryptPayload {
    beginDates: SearchPeriod;
    arrivalLocations: PackageEncryptArrivalLocation[];
    departureLocations: DepartureLocation[];
    nights: NightCriteria[];
    datePickerMode: number;
    roomCriterias: RoomCriteria[];
    reservationType: ReservationType.Package | 1;
    paging: PagingCriteria;
    additionalFilters: Filter[];
    imageSizes: number[];
    flightType: 0 | 2;
}

export interface PackagePriceSearchEncryptResponse
    extends ApiResponse<RedirectionResult> {
}

export type PriceSearchCriteria = OnlyHotelPriceSearchEncryptPayload | PackagePriceSearchEncryptPayload;

export interface OfferRoom {
    roomKey: string;
    mealKey: string;
    accommodationKey: string;
    passengers: Array<{passengerType: number; age?: number}>;
    stopSale: boolean;
    isInstantConfirmation: boolean;
}

export interface PriceOffer {
    offerId: string;
    price: {amount: number; currency: string};
    availability: number;
    checkInDate: string;
    checkOutDate: string;
    stayNights: number;
    rooms: OfferRoom[];
    flight?: {flightDate: string; returnFlightDate: string; tourDays: number};
}

export interface PriceProduct {
    hotel: {id: string};
    offers: PriceOffer[];
}

export type PriceSearchResult =
    | {status: "empty"; criteria: PriceSearchCriteria}
    | {status: "found"; criteria: PriceSearchCriteria; products: PriceProduct[]};
