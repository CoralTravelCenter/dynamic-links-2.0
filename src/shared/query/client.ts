import {QueryClient} from "@tanstack/query-core";

const DEFAULT_STALE_TIME = 60_000;
const DEFAULT_GC_TIME = 5 * 60_000;

let dynamicLinksQueryClient: QueryClient | null = null;

export function getDynamicLinksQueryClient(): QueryClient {
    if (dynamicLinksQueryClient) {
        return dynamicLinksQueryClient;
    }

    dynamicLinksQueryClient = new QueryClient({
        defaultOptions: {
            queries: {
                staleTime: DEFAULT_STALE_TIME,
                gcTime: DEFAULT_GC_TIME,
                retry: 0,
            },
            mutations: {
                retry: 0,
            },
        },
    });

    return dynamicLinksQueryClient;
}
