import type {QueryKey} from "@tanstack/query-core";
import type {SearchRun} from "../domain/types";
import {stableStringify} from "../lib/stableStringify";
import {getDynamicLinksQueryClient} from "./client";
import {isDirectoryKey} from "./keys";
import {persistQueryData, readDirectoryRecord} from "./persister";

export interface FetchDynamicLinksQueryOptions<T> {
    queryKey: QueryKey;
    queryFn: () => Promise<T>;
    run?: SearchRun;
    staleTime?: number;
    gcTime?: number;
    persistMaxAge?: number;
}

async function load<T>(options: FetchDynamicLinksQueryOptions<T>): Promise<T> {
    const {queryKey, queryFn, run, staleTime = 0, persistMaxAge = 0} = options;
    if (!isDirectoryKey(queryKey)) return queryFn();

    const client = getDynamicLinksQueryClient();
    const cached = client.getQueryState<T>(queryKey);
    if (cached?.data !== undefined) {
        const age = Date.now() - cached.dataUpdatedAt;
        if (age >= 0 && age < staleTime) return cached.data;
    }
    const saved = readDirectoryRecord<T>(queryKey, Math.min(staleTime, persistMaxAge));
    if (saved) {
        client.setQueryData(queryKey, saved.data, {updatedAt: saved.createdAt});
        return saved.data;
    }

    const data = await queryFn();
    run?.signal.throwIfAborted();
    const updatedAt = Date.now();
    client.setQueryData(queryKey, data, {updatedAt});
    if (persistMaxAge > 0) persistQueryData(queryKey, data, updatedAt);
    return data;
}

export async function fetchDynamicLinksQuery<T>(options: FetchDynamicLinksQueryOptions<T>): Promise<T> {
    const {run, queryKey} = options;
    if (!run) return load(options);
    run.signal.throwIfAborted();
    if (performance.now() >= run.deadline) throw new Error("Search timed out");
    const id = stableStringify(queryKey);
    const cached = run.requests.get(id);
    if (cached) return cached as Promise<T>;
    const request = load(options);
    run.requests.set(id, request);
    return request;
}
