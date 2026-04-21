import type {QueryFunction, QueryKey} from "@tanstack/query-core";
import {getDynamicLinksQueryClient} from "./client";
import {persistQueryData, readPersistedQueryData} from "./persister";

export interface FetchDynamicLinksQueryOptions<TData> {
    queryKey: QueryKey;
    queryFn: QueryFunction<TData, QueryKey>;
    staleTime: number;
    gcTime: number;
    persistMaxAge?: number;
}

export async function fetchDynamicLinksQuery<TData>(
    options: FetchDynamicLinksQueryOptions<TData>,
): Promise<TData> {
    const queryClient = getDynamicLinksQueryClient();

    if (typeof options.persistMaxAge === "number" && options.persistMaxAge > 0) {
        const persistedData = readPersistedQueryData<TData>(options.queryKey, options.persistMaxAge);

        if (persistedData !== null) {
            queryClient.setQueryData(options.queryKey, persistedData);
            return persistedData;
        }
    }

    const data = await queryClient.ensureQueryData({
        queryKey: options.queryKey,
        queryFn: options.queryFn,
        staleTime: options.staleTime,
        gcTime: options.gcTime,
    });

    if (typeof options.persistMaxAge === "number" && options.persistMaxAge > 0) {
        persistQueryData(options.queryKey, data);
    }

    return data;
}
