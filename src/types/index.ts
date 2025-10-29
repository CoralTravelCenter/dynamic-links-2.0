export type ISODateString =
    `${number}${number}${number}${number}-${number}${number}-${number}${number}`;

export enum LocationType {
    /** 0 = Country */
    Country = 0,
    /** 7 = Hotel */
    Hotel = 7,
}

export enum ReservationType {
    Package = 1,
    OnlyHotel = 2,
}

export enum SortType {
    Default = 0,
}

export enum MessageType {
    Info = 0,
    Warning = 1,
    Error = 2,
}

export enum ProviderCode {
    Unknown = 0,
}
