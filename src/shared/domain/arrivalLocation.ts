import {ArrivalLocation} from "./types";

export function normalizeCountryLocation(item: ArrivalLocation): ArrivalLocation {
    return {
        id: item.id,
        name: item.name,
        friendlyUrl: item.friendlyUrl,
        type: item.type,
        parent: item.parent,
        children: item.children || [],
    };
}

export function normalizeHotelLocation(item: ArrivalLocation): ArrivalLocation {
    return {
        id: item.id.split("-")[0],
        name: item.name,
        friendlyUrl: item.friendlyUrl,
        type: item.type,
        parent: item.parent
            ? {
                id: item.parent.id,
                type: item.parent.type,
                name: item.parent.name,
                countryId: item.parent.countryId,
            }
            : undefined,
        children: [],
    };
}
