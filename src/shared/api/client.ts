import {B2CApiEndpoint, resolveB2CEndpointUrl} from "./endpoints";

export interface B2CApiRequestOptions {
    signal?: AbortSignal;
}

const JSON_CONTENT_TYPE = "application/json;charset=utf-8";
const REQUEST_TIMEOUT_MS = 15_000;

function createHttpError(endpoint: string, response: Response): Error {
    return Object.assign(
        new Error(
            `B2C API request failed: ${response.status} ${response.statusText} for ${endpoint}`,
        ),
        {
            status: response.status,
            statusText: response.statusText,
            endpoint,
        },
    );
}

function createRequestError(endpoint: string, error: unknown, didTimeout = false): Error {
    if (didTimeout) {
        return Object.assign(
            new Error(`B2C API request timed out for ${endpoint}`),
            {cause: error, endpoint},
        );
    }

    if (error instanceof Error && error.name === "AbortError") {
        return Object.assign(
            new Error(`B2C API request aborted for ${endpoint}`),
            {cause: error, endpoint},
        );
    }

    return Object.assign(
        new Error(`B2C API request failed for ${endpoint}`),
        {cause: error, endpoint},
    );
}

function buildSearchParams(params: Record<string, unknown> | undefined): string {
    if (!params) {
        return "";
    }

    const searchParams = new URLSearchParams();

    for (const [key, value] of Object.entries(params)) {
        if (value === undefined || value === null) {
            continue;
        }

        if (Array.isArray(value)) {
            for (const item of value) {
                searchParams.append(key, String(item));
            }

            continue;
        }

        searchParams.append(key, String(value));
    }

    return searchParams.toString();
}

function appendSearchParams(url: string, params: Record<string, unknown> | undefined): string {
    const search = buildSearchParams(params);

    if (!search) {
        return url;
    }

    const requestUrl = new URL(url, window.location.origin);
    requestUrl.search = requestUrl.search
        ? `${requestUrl.search}&${search}`
        : `?${search}`;

    if (/^https?:\/\//.test(url)) {
        return requestUrl.toString();
    }

    return `${requestUrl.pathname}${requestUrl.search}${requestUrl.hash}`;
}

function createManagedAbortSignal(signal?: AbortSignal): {
    signal: AbortSignal;
    cleanup: () => void;
    didTimeout: () => boolean;
} {
    const controller = new AbortController();
    let timedOut = false;

    const timeoutId = window.setTimeout(() => {
        timedOut = true;
        controller.abort();
    }, REQUEST_TIMEOUT_MS);

    const abortFromCaller = () => controller.abort();

    if (signal) {
        if (signal.aborted) {
            abortFromCaller();
        } else {
            signal.addEventListener("abort", abortFromCaller, {once: true});
        }
    }

    return {
        signal: controller.signal,
        cleanup: () => {
            window.clearTimeout(timeoutId);
            signal?.removeEventListener("abort", abortFromCaller);
        },
        didTimeout: () => timedOut,
    };
}

export async function doRequestToServer<TResponse, TPayload = undefined>(
    endpoint: string | B2CApiEndpoint,
    data?: TPayload,
    method?: "POST" | "GET",
    options: B2CApiRequestOptions = {},
): Promise<TResponse> {
    const resolvedEndpoint = typeof endpoint === "string"
        ? {method: method ?? "POST", path: endpoint}
        : endpoint;

    const requestMethod = method ?? resolvedEndpoint.method;
    const url = typeof endpoint === "string"
        ? endpoint
        : resolveB2CEndpointUrl(resolvedEndpoint);

    const requestUrl = requestMethod === "GET"
        ? appendSearchParams(url, data as Record<string, unknown> | undefined)
        : url;

    const requestContext = createManagedAbortSignal(options.signal);

    try {
        const response = await fetch(requestUrl, {
            method: requestMethod,
            signal: requestContext.signal,
            headers: {
                "Content-Type": JSON_CONTENT_TYPE,
            },
            body: requestMethod === "POST"
                ? JSON.stringify(data ?? {})
                : undefined,
        });

        if (!response.ok) {
            throw createHttpError(requestUrl, response);
        }

        return await response.json() as TResponse;
    } catch (error) {
        if (error instanceof Error && "status" in error) {
            throw error;
        }

        throw createRequestError(requestUrl, error, requestContext.didTimeout());
    } finally {
        requestContext.cleanup();
    }
}
