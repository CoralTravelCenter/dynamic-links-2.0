import {PriceSearchResult, OfferRoom} from "../api/types";
import {offerConstraints} from "./searchPayload";
import {OfferConstraints, ParsedFilters, Passenger, Product, SearchPeriod, SearchPeriodInput, SearchWindow, SearchRun} from "./types";
import {addDays} from "../../utils";
import {SEARCH_DEFAULTS} from "../../constants";

export interface ResolvedSearchRequestParams {
    destinationNames: string[];
    run?: SearchRun;
    dates: SearchPeriod;
    nights: number;
    filters: ParsedFilters;
    passengers: Passenger[];
}

export interface ExtractedSearchParams {
    destination: string[];
    filters: ParsedFilters;
    period?: SearchPeriod;
    depth?: number;
    nights: number;
    passengers: Passenger[];
}

export interface SearchValidationMessages {
    destination: string;
    dates: string;
    nights: string;
    passengers: string;
}

export function assertResolvedSearchParams(
    params: ResolvedSearchRequestParams,
    messages: SearchValidationMessages,
): void {
    if (!params.destinationNames.length) {
        throw new Error(messages.destination);
    }

    if (params.dates.length !== 2 || !params.dates[0] || !params.dates[1]) {
        throw new Error(messages.dates);
    }

    if (!Number.isFinite(params.nights) || params.nights <= 0) {
        throw new Error(messages.nights);
    }

    if (!Array.isArray(params.passengers) || params.passengers.length === 0) {
        throw new Error(messages.passengers);
    }
}

export function normalizeNights(value: string | number | undefined, product: Product): number[] {
    const input = String(value ?? SEARCH_DEFAULTS.nights);
    const single = /^\d+$/.test(input);
    if (!single && (product === "onlyhotel" || !/^\d+(?:-\d+|(?:,\d+)+)$/.test(input))) {
        throw new Error("Invalid nights format");
    }
    const values = input.split(/[,-]/).map(Number);
    if (values.some(n => n < 1 || n > 31)) throw new Error("Invalid duration");
    if (!input.includes("-")) return [...new Set(values)];
    const [first, last] = values;
    if (last < first) throw new Error("Reversed duration");
    return Array.from({length: last - first + 1}, (_, i) => first + i);
}

export function normalizePassengers(adults: number | Passenger[] = 2, children: number[] = []): Passenger[] {
    if (typeof adults === "number" && (!Number.isInteger(adults) || adults < 1 || adults > 6)) {
        throw new Error("Invalid adult count");
    }
    const people = typeof adults === "number"
        ? [...Array.from({length: adults}, () => ({age: 20, passengerType: 0})),
            ...children.map(age => ({age, passengerType: 1}))]
        : adults.map(person => ({...person}));
    const count = people.filter(p => p.passengerType === 0).length;
    if (count < 1 || count > 6 || people.length - count > 4 ||
        people.some(p => !Number.isInteger(p.age) || p.age < 0 ||
            (p.passengerType !== 0 && (p.passengerType !== 1 || p.age > 17)))) {
        throw new Error("Invalid passengers");
    }
    return people;
}

export function searchWindow(today: string, input: SearchPeriodInput = {}): SearchWindow {
    const {depth = SEARCH_DEFAULTS.depthDays, window = 30, period} = input;
    addDays(today, 0);
    if (!Number.isInteger(depth) || depth < 0 || depth > 365 || !Number.isSafeInteger(window) || window < 1) {
        throw new Error("Invalid depth or window");
    }
    if (period) {
        const [start, end] = period;
        addDays(start, 0);
        addDays(end, 0);
        if (start > end) throw new Error("Reversed period");
        if (end >= today) return {mode: "fixed", start: start < today ? today : start, end, window};
    }
    const start = addDays(today, period ? SEARCH_DEFAULTS.depthDays : depth);
    return {mode: "relative", start, end: addDays(start, window - 1), window};
}

export function additionalWindow(
    range: SearchWindow, completedPeriod: "found" | "empty" | "error",
): SearchWindow | undefined {
    if (completedPeriod !== "empty" || range.mode !== "fixed") return;
    return {mode: "additional", start: addDays(range.end, 1),
        end: addDays(range.end, range.window), window: range.window};
}

function sameOccupancy(requested: Passenger[], actual: OfferRoom["passengers"]): boolean {
    if (requested.length !== actual.length) return false;
    const remaining = [...requested];
    // Coral may omit ages. Match known ages first, then compare the remaining types.
    for (const p of [...actual].sort((a, b) => Number(a.age == null) - Number(b.age == null))) {
        const i = remaining.findIndex(r => r.passengerType === p.passengerType &&
            (p.age == null || p.age === r.age));
        if (i < 0) return false;
        remaining.splice(i, 1);
    }
    return true;
}

export function findCandidates(result: PriceSearchResult, constraints: OfferConstraints = {}) {
    if (result.status === "empty") return [];
    const {criteria} = result;
    const filters = offerConstraints(criteria.additionalFilters);
    const {available, instant, price} = {...filters, ...constraints};
    const [start, end] = criteria.beginDates;
    const hotels = criteria.arrivalLocations;
    const candidates = [];
    for (const {hotel, offers} of result.products) {
        if (hotels.every(loc => loc.type === 7) &&
            !hotels.some(loc => loc.id.replace(/-7$/, "") === String(hotel.id).replace(/-7$/, ""))) continue;
        for (const offer of offers) {
            const {amount, currency} = offer.price;
            const {checkInDate, checkOutDate, stayNights} = offer;
            const flight = criteria.reservationType === 1 ? offer.flight : undefined;
            const date = flight?.flightDate ?? checkInDate;
            const nights = flight?.tourDays ?? stayNights;
            if (flight ? date < start || date > end || checkInDate < date || checkOutDate > flight.returnFlightDate
                : checkInDate !== start || checkOutDate !== end) continue;
            if (!criteria.nights.some(n => n.value === nights)) continue;
            if (price && currency !== "RUB") throw new Error("Incomparable currency");
            if (price && (amount < price[0] || amount > price[1])) continue;
            if (available && offer.availability !== 1) continue;
            if (criteria.roomCriterias.length !== 1 || offer.rooms.length !== 1) {
                throw new Error("Expected one room per offer");
            }
            const room = offer.rooms[0];
            const passengers = criteria.roomCriterias[0].passengers;
            if (room.stopSale || (instant && !room.isInstantConfirmation) ||
                !sameOccupancy(passengers, room.passengers)) continue;
            candidates.push({
                criteria, hotelId: hotel.id, offerId: offer.offerId, date, nights,
                checkInDate, checkOutDate, stayNights, returnDate: flight?.returnFlightDate,
                roomKey: room.roomKey, mealKey: room.mealKey, accommodationKey: room.accommodationKey,
                passengers, availability: offer.availability, stopSale: room.stopSale,
                isInstantConfirmation: room.isInstantConfirmation, amount, currency,
            });
        }
    }
    return candidates;
}
