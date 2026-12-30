import {ArrivalLocation, DestinationKind, LocationType} from "./types";

export function normalizeLocationName(text: string): string {
    return text.trim().toLowerCase().replace(/[-_\s]+/g, " ");
}

const countryAliases: Record<string, string> = {turkey: "1-0", egypt: "12-0"};

function matches(item: ArrivalLocation, key: string, kind: DestinationKind): boolean {
    const hotel = item.type === LocationType.Hotel;
    if (kind === "hotel" && !hotel || kind === "to" && hotel) return false;
    if (!hotel && ![0, 3, 5].includes(item.type)) return false;
    const name = normalizeLocationName(item.name);
    if (name === key || normalizeLocationName(item.friendlyUrl ?? "") === key) return true;
    if (hotel) {
        // Coral appends a promotional suffix to some exact hotel names (R26).
        return normalizeLocationName(item.name.split(" - ")[0]) === key;
    }
    const alias = item.name.match(/\(([^()]+)\)$/)?.[1];
    return (alias !== undefined && normalizeLocationName(alias) === key)
        || (item.type === LocationType.Country && countryAliases[key] === item.id);
}

export async function resolveArrivals(
    names: string[], kind: DestinationKind,
    lookup: (text: string) => Promise<ArrivalLocation[]>,
): Promise<ArrivalLocation[]> {
    if (!names.length || names.some(name => !name.trim())) throw new Error("Missing destination");
    const unique = new Map<string, string>();
    for (const name of names) {
        const text = name.trim();
        unique.set(/^\d+-7$/.test(text) ? text : normalizeLocationName(text), text);
    }
    const resolved = await Promise.all([...unique].map(async ([key, text]) => {
        if (/^\d+-7$/.test(text)) {
            if (kind === "to") throw new Error("Hotel ID is not a region");
            return {id: text, type: LocationType.Hotel, name: text};
        }
        const options = await lookup(text);
        if (!Array.isArray(options)) throw new Error("Incomplete location response");
        const matchesById = new Map<string, ArrivalLocation>();
        for (const item of options) {
            if (!item?.id || !item.name || !Number.isInteger(item.type)) throw new Error("Invalid location");
            if (matches(item, key, kind)) matchesById.set(item.type + ":" + item.id, item);
        }
        if (matchesById.size > 1) throw new Error("Ambiguous destination: " + text);
        if (!matchesById.size && kind !== "hotel") throw new Error("Unknown destination: " + text);
        return matchesById.values().next().value;
    }));
    const locations = new Map<string, ArrivalLocation>();
    for (const item of resolved) {
        if (!item) continue;
        const id = item.type === LocationType.Hotel ? item.id.replace(/-7$/, "") : item.id;
        const identity = item.type + ":" + id;
        if (locations.has(identity) && item.name === item.id) continue;
        // The published Widget uses bare hotel IDs, Redirect uses Coral's typed IDs.
        locations.set(identity, {...item, id: item.type === 7 && kind !== "widget" ? id + "-7" : id});
    }
    if (!locations.size) throw new Error("No matching destinations");
    return [...locations.values()];
}
