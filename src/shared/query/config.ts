const directory = {
    staleTime: 30 * 60_000,
    gcTime: 60 * 60_000,
    persistMaxAge: 30 * 60_000,
} as const;

export const dynamicLinksQueryConfig = {
    onlyHotelArrivalLocations: directory,
    packageArrivalLocations: directory,
} as const;
