import {describe, expect, it, vi} from "vitest";
import {additionalWindow, normalizeNights, normalizePassengers, searchWindow} from "./search";
import {addDays, calculateDates, moscowToday} from "../../utils";
import {resolveArrivals} from "./arrivalLocation";
import {resolveDeparture} from "./departureLocation";

describe("search conditions", () => {
    it("uses the Moscow day on both sides of midnight", () => {
        expect(moscowToday(new Date("2027-04-01T20:59:59Z"))).toBe("2027-04-01");
        const now = new Date("2027-04-01T21:00:00Z");
        expect(moscowToday(now)).toBe("2027-04-02");
        expect(calculateDates(undefined, undefined, moscowToday(now))).toEqual(["2027-04-16", "2027-04-23"]);
    });

    it.each([[1, "2027-04-15"], [2, "2027-04-16"], [30, "2027-05-14"], [91, "2027-07-14"]] as const)(
        "counts %d dates inclusively", (window, end) => {
            const range = searchWindow("2027-04-01", {window});
            expect(range).toMatchObject({start: "2027-04-15", end, mode: "relative"});
            expect(additionalWindow(range, "empty")).toBeUndefined();
        });

    it("clips a long fixed period, only extending after confirmed exhaustion", () => {
        const fixed = searchWindow("2027-01-01", {period: ["2026-12-01", "2027-05-01"], window: 2});
        expect(fixed).toMatchObject({start: "2027-01-01", end: "2027-05-01"});
        expect(additionalWindow(fixed, "found")).toBeUndefined();
        expect(additionalWindow(fixed, "error")).toBeUndefined();
        const extra = additionalWindow(fixed, "empty")!;
        expect(extra).toMatchObject({mode: "additional", start: "2027-05-02", end: "2027-05-03"});
        expect(additionalWindow(extra, "empty")).toBeUndefined();
    });

    it("includes D+30 and excludes D+31, ignoring depth for expired periods", () => {
        const input = {period: ["2027-02-01", "2027-02-20"] as [string, string], depth: 100};
        expect(additionalWindow(searchWindow("2027-02-20", input), "empty"))
            .toMatchObject({start: "2027-02-21", end: "2027-03-22"});
        expect(searchWindow("2027-02-21", input)).toMatchObject({start: "2027-03-07", mode: "relative"});
    });

    it("checks calendar boundaries before accepting or extending a search", () => {
        expect(addDays("2027-12-31", 1)).toBe("2028-01-01");
        expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
        expect(() => addDays("2027-02-29", 1)).toThrow();
        expect(() => calculateDates(0, 7, "9999-12-31")).toThrow();
        expect(() => searchWindow("2027-01-01", {window: 0})).toThrow();
        const fixed = searchWindow("2027-01-01", {period: ["9999-12-01", "9999-12-30"]});
        expect(() => additionalWindow(fixed, "empty")).toThrow();
    });

    it("retains distinct durations, equal child ages and explicit adult ages", () => {
        expect(normalizeNights("7-10", "package")).toEqual([7, 8, 9, 10]);
        expect(normalizeNights("7,10,7,14", "package")).toEqual([7, 10, 14]);
        expect(normalizeNights(undefined, "onlyhotel")).toEqual([7]);
        for (const n of ["1-32", "10-7", "0", "7x", "7,,8", "7.0"]) {
            expect(() => normalizeNights(n, "package")).toThrow();
        }
        expect(() => normalizeNights("7,8", "onlyhotel")).toThrow();
        expect(normalizePassengers(2, [5, 5]).map(p => p.age)).toEqual([20, 20, 5, 5]);
        expect(normalizePassengers([{age: 35, passengerType: 0}])[0].age).toBe(35);
        expect(() => normalizePassengers(7)).toThrow();
        expect(() => normalizePassengers(1, [18])).toThrow();
    });
});

describe("location identity", () => {
    const hotel = {id: "978-7", type: 7, name: "RIXOS PREMIUM BELEK - THE LAND OF LEGENDS FREE ACCESS"};
    it("resolves all names concurrently and keeps ID, alias and missing hotel semantics", async () => {
        const lookup = vi.fn(async (text: string) => text === "missing" ? [] : [hotel]);
        const pending = resolveArrivals(["rixos-premium-belek", "978-7", "missing"], "hotel", lookup);
        expect(lookup).toHaveBeenCalledTimes(2);
        expect((await pending).map(x => x.id)).toEqual(["978-7"]);
        await expect(resolveArrivals(["missing"], "hotel", lookup)).rejects.toThrow();
        await expect(resolveArrivals(["978-7", "missing"], "hotel", async () => {
            throw new Error("offline");
        })).rejects.toThrow("offline");
    });
    it("does not substitute hotels, city centres or ambiguous objects", async () => {
        const country = {id: "1-0", type: 0, name: "Турция", friendlyUrl: "turtsiya"};
        const resort = {id: "8-5", type: 5, name: "Кемер (Kemer)", friendlyUrl: "kemer"};
        const lookup = async () => [{...hotel, name: "HOLIDAY VILLAGE TURKEY"}, country,
            {...resort, type: 6, id: "106-6"}, resort];
        expect((await resolveArrivals(["turkey", "kemer"], "to", lookup)).map(x => x.id))
            .toEqual(["1-0", "8-5"]);
        await expect(resolveArrivals(["turkey", "missing"], "to", lookup)).rejects.toThrow();
        await expect(resolveArrivals(["Rixos Premium Belek"], "hotel", async () =>
            [hotel, {...hotel, id: "123-7"}])).rejects.toThrow();
        expect(resolveDeparture("moscow").id).toBe("2671-5");
        expect(() => resolveDeparture("missing")).toThrow();
    });
});
