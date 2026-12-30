import {PackageArrivalLocationResponse} from "../shared/api/types";
import {ArrivalLocation, DestinationKind, SearchRun} from "../shared/domain/types";
import {resolveArrivals} from "../shared/domain/arrivalLocation";
import {resolveDeparture} from "../shared/domain/departureLocation";
import {doRequestToServer, PACKAGE_ENDPOINTS} from "../api";
import {dynamicLinksQueryConfig} from "../shared/query/config";
import {fetchDynamicLinksQuery} from "../shared/query/fetchQuery";
import {dynamicLinksQueryKeys} from "../shared/query/keys";

export function fetchPackageArrivalLocations(
    names: string[], kind: DestinationKind = "widget", run?: SearchRun, departure = resolveDeparture(),
): Promise<ArrivalLocation[]> {
    return resolveArrivals(names, kind, text => fetchDynamicLinksQuery({
        ...dynamicLinksQueryConfig.packageArrivalLocations,
        queryKey: dynamicLinksQueryKeys.packageArrivalLocations([text], departure.id, kind),
        run,
        queryFn: async () => {
            const payload = {text, departureLocations: [departure]};
            const response = await doRequestToServer<PackageArrivalLocationResponse, typeof payload>(
                PACKAGE_ENDPOINTS.LIST_ARRIVAL_LOCATIONS, payload, "POST", {run},
            );
            if (!Array.isArray(response.result?.locations)) throw new Error("Missing Coral locations");
            return response.result.locations;
        },
    }));
}
