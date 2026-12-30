import {reportDynamicLinksError} from "../errors";
import {openExternalUrl} from "../lib/openExternalUrl";
import {resolveLinkSearchDates} from "../lib/linkSearchParams";
import {DynamicLinkSearchStrategy} from "./searchStrategy";
import {SearchRun} from "../domain/types";
import {moscowToday} from "../../utils";

export async function runSearch<T>(
    source: SearchRun["source"],
    search: (run: SearchRun) => Promise<T>,
    tags = new URLSearchParams(),
): Promise<T> {
    const deadline = performance.now() + 10_000;
    const controller = new AbortController();
    const run: SearchRun = {
        source, id: Symbol(source), today: moscowToday(), deadline, tags,
        signal: controller.signal, requests: new Map(), requestCount: 0,
    };
    const timeout = new Error("Search timed out");
    let timer: ReturnType<typeof setTimeout>;
    const expired = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
            reject(timeout);
            controller.abort(timeout);
        }, Math.max(0, deadline - performance.now()));
    });
    try {
        const value = await Promise.race([search(run), expired]);
        if (performance.now() >= deadline) throw timeout;
        return value;
    } finally {
        clearTimeout(timer!);
        controller.abort();
        run.requests.clear();
    }
}

export async function executeSearchStrategy(
    target: HTMLAnchorElement,
    strategy: DynamicLinkSearchStrategy,
): Promise<void> {
    if (!target || !(target instanceof HTMLAnchorElement)) {
        return;
    }

    let destinationNames: string[] | undefined;

    try {
        const redirectUrl = await runSearch("widget", run => {
            const params = strategy.extractParams(target);
            destinationNames = params.destination;
            return strategy.getRedirectUrl({
                run, destinationNames,
                dates: resolveLinkSearchDates(params, run.today),
                nights: params.nights,
                filters: params.filters,
                passengers: params.passengers,
            });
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
