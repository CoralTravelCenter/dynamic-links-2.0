import {
    REDIRECT_SERVICE_PARAM_KEYS,
    RedirectServiceParams,
} from "../../constants";
import {RedirectionResult} from "../api/types";

function serializeRedirectServiceParams(params: RedirectServiceParams): string {
    return Object.entries(params)
        .filter((entry): entry is [keyof RedirectServiceParams, string] => {
            const [, value] = entry;
            return typeof value === "string" && value.length > 0;
        })
        .map(([semanticKey, value]) => {
            const queryKey = REDIRECT_SERVICE_PARAM_KEYS[semanticKey as keyof typeof REDIRECT_SERVICE_PARAM_KEYS];
            return `${queryKey}=${encodeURIComponent(value)}`;
        })
        .join("&");
}

export function buildRedirectUrl(
    result: Partial<RedirectionResult>,
    serviceParams: RedirectServiceParams,
): string {
    const {
        redirectionUrl,
        queryParam,
        redirectionUrlWithQueryParam,
    } = result;

    const baseUrl = redirectionUrlWithQueryParam
        ?? (redirectionUrl && queryParam ? `${redirectionUrl}?${queryParam}` : null);

    if (!baseUrl) {
        throw new Error("Invalid response: missing redirection URL or query parameter");
    }

    const serviceQuery = serializeRedirectServiceParams(serviceParams);

    if (!serviceQuery) {
        return baseUrl;
    }

    const separator = baseUrl.includes("?")
        ? (baseUrl.endsWith("?") || baseUrl.endsWith("&") ? "" : "&")
        : "?";

    return `${baseUrl}${separator}${serviceQuery}`;
}
