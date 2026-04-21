import type {QueryKey} from "@tanstack/query-core";
import {stableStringify} from "../lib/stableStringify";

const DYNAMIC_LINKS_PERSISTENCE_PREFIX = "dynamic-links:query";
const DYNAMIC_LINKS_PERSISTENCE_BUSTER = "dynamic-links-v1";

interface PersistedQueryRecord<TData> {
    buster: string;
    createdAt: number;
    data: TData;
}

function canUseSessionStorage(): boolean {
    try {
        return typeof window !== "undefined" && typeof window.sessionStorage !== "undefined";
    } catch {
        return false;
    }
}

function toPersistedQueryStorageKey(queryKey: QueryKey): string {
    return `${DYNAMIC_LINKS_PERSISTENCE_PREFIX}:${stableStringify(queryKey)}`;
}

export function readPersistedQueryData<TData>(
    queryKey: QueryKey,
    maxAge: number,
): TData | null {
    if (!canUseSessionStorage()) {
        return null;
    }

    const storageKey = toPersistedQueryStorageKey(queryKey);
    const rawValue = window.sessionStorage.getItem(storageKey);

    if (!rawValue) {
        return null;
    }

    try {
        const persistedRecord = JSON.parse(rawValue) as PersistedQueryRecord<TData>;
        const isExpired = Date.now() - persistedRecord.createdAt > maxAge;
        const isInvalidBuster = persistedRecord.buster !== DYNAMIC_LINKS_PERSISTENCE_BUSTER;

        if (isExpired || isInvalidBuster) {
            window.sessionStorage.removeItem(storageKey);
            return null;
        }

        return persistedRecord.data;
    } catch {
        window.sessionStorage.removeItem(storageKey);
        return null;
    }
}

export function persistQueryData<TData>(
    queryKey: QueryKey,
    data: TData,
): void {
    if (!canUseSessionStorage()) {
        return;
    }

    const storageKey = toPersistedQueryStorageKey(queryKey);
    const payload: PersistedQueryRecord<TData> = {
        buster: DYNAMIC_LINKS_PERSISTENCE_BUSTER,
        createdAt: Date.now(),
        data,
    };

    try {
        window.sessionStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {
        window.sessionStorage.removeItem(storageKey);
    }
}
