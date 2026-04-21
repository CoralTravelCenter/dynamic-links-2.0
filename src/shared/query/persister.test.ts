import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import {persistQueryData, readPersistedQueryData} from "./persister";

class MemorySessionStorage {
    private readonly store = new Map<string, string>();

    getItem(key: string): string | null {
        return this.store.get(key) ?? null;
    }

    setItem(key: string, value: string): void {
        this.store.set(key, value);
    }

    removeItem(key: string): void {
        this.store.delete(key);
    }
}

describe("query persister", () => {
    beforeEach(() => {
        vi.stubGlobal("window", {
            sessionStorage: new MemorySessionStorage(),
        } as unknown as Window);
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it("persists and restores query data", () => {
        const queryKey = ["dynamic-links", "package", "arrival-locations", "egypt"];
        persistQueryData(queryKey, {items: [1, 2, 3]});

        expect(readPersistedQueryData<{items: number[]}>(queryKey, 60_000)).toEqual({
            items: [1, 2, 3],
        });
    });

    it("expires persisted query data by maxAge", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));

        const queryKey = ["dynamic-links", "onlyhotel", "arrival-locations", "turkey"];
        persistQueryData(queryKey, {items: ["a"]});

        vi.setSystemTime(new Date("2026-01-01T01:00:00.000Z"));

        expect(readPersistedQueryData(queryKey, 1_000)).toBeNull();
    });
});
