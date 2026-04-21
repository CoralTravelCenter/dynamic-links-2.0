import {extractOnlyHotelParams} from "../onlyhotel/extractOnlyHotelParams";
import {getOnlyHotelRedirectUrl} from "../onlyhotel/getOnlyHotelRedirectUrl";
import {extractPackageParams} from "../package/extractPackageParams";
import {getPackageRedirectUrl} from "../package/getPackageRedirectUrl";
import {DynamicLinkSearchStrategy} from "../shared/runtime/searchStrategy";

export const dynamicLinkSearchHandlers = {
    onlyhotel: {
        searchType: "onlyhotel",
        scope: "onlyhotel",
        extractParams: extractOnlyHotelParams,
        getRedirectUrl: getOnlyHotelRedirectUrl,
    },
    package: {
        searchType: "package",
        scope: "package",
        extractParams: extractPackageParams,
        getRedirectUrl: getPackageRedirectUrl,
    },
} as const satisfies Record<string, DynamicLinkSearchStrategy>;

export type DynamicLinkSearchType = keyof typeof dynamicLinkSearchHandlers;

export function getDynamicLinkSearchStrategy(
    searchType: string | null,
): DynamicLinkSearchStrategy | null {
    if (!searchType) {
        return null;
    }

    if (!(searchType in dynamicLinkSearchHandlers)) {
        return null;
    }

    return dynamicLinkSearchHandlers[searchType as DynamicLinkSearchType];
}
