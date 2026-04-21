import {API_CONFIG} from "../constants";
import {
    ArrivalLocation,
    Passenger,
    ParsedFilters,
    ReservationType,
    SearchPeriod,
} from "../shared/domain/types";
import {OnlyHotelPriceSearchEncryptPayload} from "../shared/api/types";
import {
    buildAdditionalFilters,
    buildDefaultPagingCriteria,
    buildDefaultRoomCriterias,
    toArrivalLocationCriteria,
} from "../shared/domain/searchPayload";

interface BuildOnlyHotelPriceSearchPayloadParams {
    locations: ArrivalLocation[];
    dates: SearchPeriod;
    nights: number;
    filters: ParsedFilters;
    passengers: Passenger[];
}

export function buildOnlyHotelPriceSearchPayload(
    params: BuildOnlyHotelPriceSearchPayloadParams,
): OnlyHotelPriceSearchEncryptPayload {
    const [startDate, endDate] = params.dates;

    return {
        beginDates: [startDate, endDate],
        arrivalLocations: toArrivalLocationCriteria(params.locations),
        nights: [{value: params.nights}],
        roomCriterias: buildDefaultRoomCriterias(params.passengers),
        reservationType: ReservationType.OnlyHotel,
        paging: buildDefaultPagingCriteria(),
        additionalFilters: buildAdditionalFilters(params.locations, params.filters),
        imageSizes: [...API_CONFIG.DEFAULT_IMAGE_SIZES],
        categories: [],
    };
}
