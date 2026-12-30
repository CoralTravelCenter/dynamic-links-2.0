import type {QueryKey} from "@tanstack/query-core";
import {stableStringify} from "../lib/stableStringify";
import {isDirectoryKey} from "./keys";

const version = "dynamic-links-v2";

interface RecordData<T> {
    buster: string;
    createdAt: number;
    data: T;
}

function storageKey(queryKey: QueryKey): string {
    return "dynamic-links:query:" + stableStringify(queryKey);
}

export function readDirectoryRecord<T>(key: QueryKey, maxAge: number): RecordData<T> | null {
    if (!isDirectoryKey(key) || typeof window === "undefined") return null;
    try {
        const name = storageKey(key);
        const value = window.sessionStorage.getItem(name);
        if (!value) return null;
        const record = JSON.parse(value) as RecordData<T>;
        const age = Date.now() - record.createdAt;
        if (record.buster === version && Number.isFinite(record.createdAt) &&
            age >= 0 && age < maxAge && record.data != null) return record;
        window.sessionStorage.removeItem(name);
    } catch {
        // Storage access, parsing and even removal can fail in private browsing.
    }
    return null;
}

export function readPersistedQueryData<T>(key: QueryKey, maxAge: number): T | null {
    return readDirectoryRecord<T>(key, maxAge)?.data ?? null;
}

export function persistQueryData<T>(key: QueryKey, data: T, createdAt = Date.now()): void {
    if (!isDirectoryKey(key) || typeof window === "undefined") return;
    try {
        window.sessionStorage.setItem(storageKey(key), JSON.stringify({buster: version, createdAt, data}));
    } catch {
        // A failed cache write must not invalidate a successful search.
    }
}
