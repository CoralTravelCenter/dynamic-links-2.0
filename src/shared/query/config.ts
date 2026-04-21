const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

export const dynamicLinksQueryConfig = {
    onlyHotelArrivalLocations: {
        staleTime: 30 * MINUTE,
        gcTime: HOUR,
        persistMaxAge: HOUR,
    },
    packageArrivalLocations: {
        staleTime: 30 * MINUTE,
        gcTime: HOUR,
        persistMaxAge: HOUR,
    },
    packageAvailableDates: {
        staleTime: 10 * MINUTE,
        gcTime: 30 * MINUTE,
        persistMaxAge: 30 * MINUTE,
    },
    packageAvailableNights: {
        staleTime: 10 * MINUTE,
        gcTime: 30 * MINUTE,
        persistMaxAge: 30 * MINUTE,
    },
    encryptRequest: {
        staleTime: MINUTE,
        gcTime: 5 * MINUTE,
    },
} as const;
