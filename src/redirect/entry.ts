import type {Product, SearchRun} from "../shared/domain/types";
import {campaignTags, checkedRedirect, CORAL_ORIGIN} from "../shared/lib/buildRedirectUrl";
import {runSearch} from "../shared/runtime/executeSearchStrategy";

const started = new WeakSet<object>();

// The dedicated entry point supplies the document, search strategy and navigation callback.
export async function startRedirect(
    page: object,
    href: string,
    product: Product,
    search: (run: SearchRun) => Promise<string | null>,
    navigate: (url: string) => void,
): Promise<void> {
    if (started.has(page)) return;
    started.add(page);
    const current = new URL(href);
    const tags = campaignTags(current);
    const home = new URL("/", CORAL_ORIGIN);
    home.search = tags.toString();
    let destination: string;
    try {
        destination = await runSearch("redirect", async run => {
            const target = await search(run);
            return target ? checkedRedirect(target, current, product, tags) : home.href;
        }, tags);
    } catch {
        destination = home.href;
    }
    navigate(destination);
}
