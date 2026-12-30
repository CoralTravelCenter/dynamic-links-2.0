import {OnlyHotelArrivalLocationResponse} from "../shared/api/types";
import {ArrivalLocation, DestinationKind, SearchRun} from "../shared/domain/types";
import {resolveArrivals} from "../shared/domain/arrivalLocation";
import {doRequestToServer, ONLY_HOTEL_ENDPOINTS} from "../api";
import {dynamicLinksQueryConfig} from "../shared/query/config";
import {fetchDynamicLinksQuery} from "../shared/query/fetchQuery";
import {dynamicLinksQueryKeys} from "../shared/query/keys";

export function fetchOnlyHotelLocations(
    names: string[], kind: DestinationKind = "widget", run?: SearchRun,
): Promise<ArrivalLocation[]> {
    return resolveArrivals(names, kind, text => fetchDynamicLinksQuery({
        ...dynamicLinksQueryConfig.onlyHotelArrivalLocations,
        queryKey: dynamicLinksQueryKeys.onlyHotelArrivalLocations([text], kind),
        run,
        queryFn: async () => {
            const payload = {text};
            const response = await doRequestToServer<OnlyHotelArrivalLocationResponse, typeof payload>(
                ONLY_HOTEL_ENDPOINTS.LIST_ARRIVAL_LOCATIONS, payload, "POST", {run},
            );
            if (!Array.isArray(response.result?.locations)) throw new Error("Missing Coral locations");
            return response.result.locations;
        },
    }));
}
