import {registerDynamicLinkHandlers} from "../app/register-link-handlers";

declare global {
    interface Window {
        DynamicLinksWidget?: {
            bootstrap: () => void;
        };
    }
}

export function bootstrapDynamicLinksWidget(): void {
    registerDynamicLinkHandlers();
}

if (typeof window !== "undefined") {
    bootstrapDynamicLinksWidget();
    window.DynamicLinksWidget ||= {
        bootstrap: bootstrapDynamicLinksWidget,
    };
}
