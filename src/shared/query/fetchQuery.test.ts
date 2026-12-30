import {afterEach, expect, it, vi} from "vitest";
import {getDynamicLinksQueryClient} from "./client";
import {fetchDynamicLinksQuery} from "./fetchQuery";
import {dynamicLinksQueryKeys as keys} from "./keys";
import {runSearch} from "../runtime/executeSearchStrategy";
import {persistQueryData, readPersistedQueryData} from "./persister";

afterEach(() => {
    getDynamicLinksQueryClient().clear();
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

const directory = keys.onlyHotelArrivalLocations(["Турция"]);
it("shares an identical probe only in its own run and counts physical calls", async () => {
    const queryFn = vi.fn().mockResolvedValueOnce(100).mockResolvedValueOnce(200).mockResolvedValueOnce(null);
    const search = () => runSearch("widget", async run => {
        const read = () => fetchDynamicLinksQuery({queryKey: ["price", 1], queryFn, run});
        const [first, second] = await Promise.all([read(), read()]);
        expect(first).toBe(second);
        expect(await read()).toBe(first);
        return first;
    });
    expect(await search()).toBe(100);
    expect(await search()).toBe(200);
    expect(await search()).toBeNull();
    expect(queryFn).toHaveBeenCalledTimes(3);
});

it("does not retry or share a live price across simultaneous clicks", async () => {
    const queryFn = vi.fn().mockRejectedValueOnce(new Error("provider")).mockResolvedValueOnce(250);
    const read = () => runSearch("widget", run =>
        fetchDynamicLinksQuery({queryKey: ["price"], queryFn, run}));
    const [a, b] = await Promise.allSettled([read(), read()]);
    expect(a.status).toBe("rejected");
    expect(b).toEqual({status: "fulfilled", value: 250});
    expect(queryFn).toHaveBeenCalledTimes(2);
});

it("separates city, product and destination type in dictionary keys", () => {
    const names = ["Example"];
    const first = keys.packageArrivalLocations(names, "2671-5", "hotel");
    expect(first).not.toEqual(keys.packageArrivalLocations(names, "100-5", "hotel"));
    expect(first).not.toEqual(keys.packageArrivalLocations(names, "2671-5", "to"));
    expect(first).not.toEqual(keys.onlyHotelArrivalLocations(names));
});

it("survives denied storage and never persists calendars or prices", async () => {
    const fail = () => { throw new Error("blocked"); };
    const storage = {getItem: fail, setItem: vi.fn(fail), removeItem: fail};
    vi.stubGlobal("window", {sessionStorage: storage});
    expect(await fetchDynamicLinksQuery({queryKey: directory, queryFn: async () => 1,
        persistMaxAge: 1000, staleTime: 500, gcTime: 2000})).toBe(1);
    storage.setItem.mockClear();
    persistQueryData(keys.packageAvailableDates([]), ["2027-01-01"]);
    expect(storage.setItem).not.toHaveBeenCalled();
});

it("never resets the age on restoration and ignores old records", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(10000);
    let value: string | null = JSON.stringify({buster: "dynamic-links-v1", createdAt: 9999, data: 4});
    vi.stubGlobal("window", {sessionStorage: {getItem: () => value,
        setItem: (_key: string, v: string) => { value = v; }, removeItem: () => { value = null; }}});
    expect(readPersistedQueryData(directory, 1000)).toBeNull();
    const queryFn = vi.fn().mockResolvedValueOnce(1).mockResolvedValueOnce(2);
    const read = () => fetchDynamicLinksQuery({queryKey: directory, queryFn,
        persistMaxAge: 1000, staleTime: 1000, gcTime: 2000});
    expect(await read()).toBe(1);
    getDynamicLinksQueryClient().clear();
    vi.setSystemTime(10999);
    expect(await read()).toBe(1);
    vi.setSystemTime(11000);
    expect(await read()).toBe(2);
});
