import {
    REDIRECT_SERVICE_PARAM_KEYS,
    RedirectServiceParams,
} from "../../constants";
import type {Product} from "../domain/types";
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

export const CORAL_ORIGIN = "https://www.coral.ru";

export function campaignTags(page: URL): URLSearchParams {
    const tags = new URLSearchParams();
    page.searchParams.forEach((value, key) => {
        if (/^(?:utm_.+|yclid|gclid|fbclid)$/.test(key)) tags.append(key, value);
    });
    return tags;
}

export function checkedRedirect(
    target: string, page: URL, product: Product, tags: URLSearchParams,
): string {
    const url = new URL(target, CORAL_ORIGIN);
    const prefix = product === "package" ? "/packagetours/" : "/onlyhotel/";
    const path = url.pathname;
    const normalized = (value: string) => decodeURIComponent(value).replace(/\/+$/, "");
    const qp = url.searchParams.getAll("qp");
    if (url.origin !== CORAL_ORIGIN || url.username || url.password ||
        !(path.startsWith(prefix) || path.startsWith("/hotels/")) ||
        /%(?:2f|5c|25)|\/\//i.test(path) || !path.split("/")[2] ||
        normalized(path) === normalized(page.pathname) ||
        qp.length !== 1 || !qp[0].trim()) {
        throw new Error("Invalid Coral redirect");
    }
    const p = url.searchParams.getAll("p");
    if (p.length > 1 || (p.length && p[0] !== (product === "package" ? "1" : "2"))) {
        throw new Error("Unexpected product");
    }
    // Append to the raw query so the opaque qp is never decoded and serialized again.
    url.hash = "";
    return tags.size ? url.href + "&" + tags.toString() : url.href;
}
