import {B2CApiEndpoint, resolveB2CEndpointUrl, PACKAGE_ENDPOINTS, ONLY_HOTEL_ENDPOINTS} from "./endpoints";
import {ApiResponse, MessageType, PriceSearchCriteria, PriceSearchResult, PriceProduct} from "./types";
import {SearchRun} from "../domain/types";
import {addDays} from "../../utils";
import {fetchDynamicLinksQuery} from "../query/fetchQuery";

export interface B2CApiRequestOptions {
    signal?: AbortSignal;
    run?: SearchRun;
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

    const timeoutId = setTimeout(() => {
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
            clearTimeout(timeoutId);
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

    const {run} = options;
    if (run && performance.now() >= run.deadline) throw new Error("Search timed out");
    const signal = run && options.signal
        ? AbortSignal.any([run.signal, options.signal])
        : run?.signal ?? options.signal;
    signal?.throwIfAborted();
    const requestContext = createManagedAbortSignal(signal);

    try {
        if (run) run.requestCount++;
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

        const body = await response.json();
        requestContext.signal.throwIfAborted();
        if (body?.meta) checkMeta(body);
        return body as TResponse;
    } catch (error) {
        if (error instanceof Error && "status" in error) {
            throw error;
        }

        throw createRequestError(requestUrl, error, requestContext.didTimeout());
    } finally {
        requestContext.cleanup();
    }
}

function checkMeta(response: {meta?: ApiResponse<unknown>["meta"]}): void {
    const meta = response?.meta;
    if (meta?.statusCode !== 200 || meta.messages?.some(m => m.type === MessageType.Error)) {
        throw new Error("Coral supplier error");
    }
}

// Empty lists are conclusive for this offer only. Actual pairing belongs to the package strategy.
export function classifyFlightLists(response: ApiResponse<{
    departureFlights?: unknown[]; returnFlights?: unknown[];
}>): "no-pair" | "check-pairs" {
    checkMeta(response);
    const {departureFlights, returnFlights} = response.result ?? {};
    if (!Array.isArray(departureFlights) || !Array.isArray(returnFlights)) {
        throw new Error("Incomplete flight lists");
    }
    return departureFlights.length && returnFlights.length ? "check-pairs" : "no-pair";
}

interface ListResult {
    searchCriterias?: Partial<PriceSearchCriteria>;
    availableSortTypes?: unknown[];
    products?: PriceProduct[];
}

function sameSelection<T>(expected: T[], received: T[], identity: (item: T) => string): boolean {
    if (!Array.isArray(received) || expected.length !== received.length) return false;
    const ids = new Set(expected.map(identity));
    return received.every(item => ids.delete(identity(item)));
}

function matchesProbe(request: PriceSearchCriteria, echo?: Partial<PriceSearchCriteria>): boolean {
    if (!echo || !Array.isArray(echo.beginDates) || echo.beginDates.length !== 2 ||
        !echo.beginDates.every((day, i) => day === request.beginDates[i]) ||
        (echo.reservationType !== undefined && echo.reservationType !== request.reservationType)) return false;

    // Coral can reorder locations (R26). Never substitute a different set.
    const locationId = ({id, type}: {id: string; type: number}) => {
        const suffix = "-" + type;
        return type + ":" + (id.endsWith(suffix) ? id.slice(0, -suffix.length) : id);
    };
    if (echo.arrivalLocations !== undefined &&
        !sameSelection(request.arrivalLocations, echo.arrivalLocations, locationId)) return false;
    if (echo.nights !== undefined &&
        !sameSelection(request.nights, echo.nights, n => String(n.value))) return false;
    if (request.reservationType === 1) {
        if ("flightType" in echo && echo.flightType !== request.flightType) return false;
        if ("departureLocations" in echo && echo.departureLocations !== undefined &&
            !sameSelection(request.departureLocations, echo.departureLocations, locationId)) return false;
    }
    return true;
}

function validateProduct(product: PriceProduct, tour: boolean): void {
    if (!product?.hotel?.id || !Array.isArray(product.offers) || !product.offers.length) {
        throw new Error("Invalid price product");
    }
    for (const offer of product.offers) {
        if (!offer?.offerId || !Number.isFinite(offer.price?.amount) || offer.price.amount < 0 ||
            !offer.price.currency || !Number.isInteger(offer.availability) ||
            !Number.isInteger(offer.stayNights) || offer.stayNights < 1 ||
            addDays(offer.checkInDate, offer.stayNights) !== offer.checkOutDate ||
            !Array.isArray(offer.rooms) || !offer.rooms.length) {
            throw new Error("Invalid price offer");
        }
        const flight = offer.flight;
        if (tour && (!flight || !Number.isInteger(flight.tourDays) || flight.tourDays < 1 ||
            addDays(flight.flightDate, flight.tourDays) !== flight.returnFlightDate)) {
            throw new Error("Incomplete tour dates");
        }
        for (const room of offer.rooms) {
            if (!room?.roomKey || !room.mealKey || !room.accommodationKey ||
                typeof room.stopSale !== "boolean" || typeof room.isInstantConfirmation !== "boolean" ||
                !Array.isArray(room.passengers) || !room.passengers.length ||
                room.passengers.some(p => p.passengerType !== 0 && p.passengerType !== 1)) {
                throw new Error("Invalid room");
            }
        }
    }
}

export async function fetchPriceSearchList(
    criteria: PriceSearchCriteria, run?: SearchRun,
): Promise<PriceSearchResult> {
    const tour = criteria.reservationType === 1;
    const endpoint = (tour ? PACKAGE_ENDPOINTS : ONLY_HOTEL_ENDPOINTS).PRICE_SEARCH_LIST;
    const payload = {
        searchCriterias: structuredClone(criteria), searchSource: 2, notIncludeFilters: true,
        getOnlyTopHotels: false, dontSearchTopHotels: true,
    };
    const queryFn = async (): Promise<PriceSearchResult> => {
        const response = await doRequestToServer<ApiResponse<ListResult>, typeof payload>(
            endpoint, payload, "POST", {run},
        );
        checkMeta(response);
        const result = response.result;
        const requested = payload.searchCriterias;
        if (!matchesProbe(requested, result?.searchCriterias) || !Array.isArray(result.availableSortTypes)) {
            throw new Error("Incomplete or mismatched price search");
        }
        if (result.products === undefined || (Array.isArray(result.products) && !result.products.length)) {
            return {status: "empty", criteria: requested};
        }
        if (!Array.isArray(result.products)) throw new Error("Invalid products");
        for (const product of result.products) validateProduct(product, tour);
        return {status: "found", criteria: requested, products: result.products};
    };
    return run ? fetchDynamicLinksQuery({
        queryKey: ["dynamic-links", endpoint.path, payload], run, queryFn,
    }) : queryFn();
}
