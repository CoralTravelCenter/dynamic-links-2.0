import {B2CApiEndpoint, resolveB2CEndpointUrl} from "./endpoints";

export function logEncryptRequest(
    scope: "onlyhotel" | "package",
    endpoint: B2CApiEndpoint,
    data: unknown,
): void {
    console.info("[DynamicLinks:encrypt]", {
        scope,
        endpoint,
        endpointType: typeof endpoint,
        url: resolveB2CEndpointUrl(endpoint),
        method: endpoint.method,
        data,
    });
}

export function logEncryptResponse(
    scope: "onlyhotel" | "package",
    endpoint: B2CApiEndpoint,
    response: unknown,
): void {
    console.info("[DynamicLinks:encrypt:response]", {
        scope,
        endpoint,
        endpointType: typeof endpoint,
        url: resolveB2CEndpointUrl(endpoint),
        method: endpoint.method,
        response,
    });
}
