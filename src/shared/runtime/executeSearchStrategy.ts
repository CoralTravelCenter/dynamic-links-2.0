import {reportDynamicLinksError} from "../errors";
import {openExternalUrl} from "../lib/openExternalUrl";
import {resolveLinkSearchDates} from "../lib/linkSearchParams";
import {DynamicLinkSearchStrategy} from "./searchStrategy";

export async function executeSearchStrategy(
    target: HTMLAnchorElement,
    strategy: DynamicLinkSearchStrategy,
): Promise<void> {
    if (!target || !(target instanceof HTMLAnchorElement)) {
        return;
    }

    let destinationNames: string[] | undefined;

    try {
        const params = strategy.extractParams(target);
        destinationNames = params.destination;

        const redirectUrl = await strategy.getRedirectUrl({
            destinationNames,
            dates: resolveLinkSearchDates(params),
            nights: params.nights,
            filters: params.filters,
            passengers: params.passengers,
        });

        openExternalUrl(redirectUrl);
    } catch (error) {
        throw reportDynamicLinksError(error, {
            scope: strategy.scope,
            action: "execute-search-strategy",
            searchType: strategy.searchType,
            details: {
                destinationNames,
                textContent: target.textContent?.trim() ?? "",
            },
        });
    }
}
