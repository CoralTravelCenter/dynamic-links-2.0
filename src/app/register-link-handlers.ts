import {isDynamicLinksError, reportDynamicLinksError} from "../shared/errors";
import {executeSearchStrategy} from "../shared/runtime/executeSearchStrategy";
import {getDynamicLinkSearchStrategy} from "./search-strategies";

let isRegistered = false;

function handleDynamicLinkClick(event: MouseEvent): void {
    const element = event.target as Element | null;
    const link = element?.closest<HTMLAnchorElement>("a[data-search-type]");

    if (!link) {
        return;
    }

    event.preventDefault();

    const type = link.getAttribute("data-search-type");
    const searchStrategy = getDynamicLinkSearchStrategy(type);

    if (!searchStrategy) {
        return;
    }

    void executeSearchStrategy(link, searchStrategy).catch((error) => {
        if (isDynamicLinksError(error)) {
            return;
        }

        reportDynamicLinksError(error, {
            scope: "search-handler-registry",
            action: "link-click",
            searchType: type ?? undefined,
            details: {
                textContent: link.textContent?.trim() ?? "",
            },
        });
    });
}

export function registerDynamicLinkHandlers(): void {
    if (isRegistered) {
        return;
    }

    document.addEventListener("click", handleDynamicLinkClick, true);
    isRegistered = true;
}
