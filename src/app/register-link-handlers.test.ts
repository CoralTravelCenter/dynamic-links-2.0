import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import {getDynamicLinksQueryClient} from "../shared/query/client";

class MemorySessionStorage {
    private readonly store = new Map<string, string>();

    getItem(key: string): string | null {
        return this.store.get(key) ?? null;
    }

    setItem(key: string, value: string): void {
        this.store.set(key, value);
    }

    removeItem(key: string): void {
        this.store.delete(key);
    }
}

class MockHTMLAnchorElement {
    readonly textContent: string | null;

    constructor(
        private readonly attributes: Record<string, string | null>,
        textContent = "Подобрать тур",
    ) {
        this.textContent = textContent;
    }

    getAttribute(name: string): string | null {
        return this.attributes[name] ?? null;
    }
}

function createAnchor(
    attributes: Record<string, string | null>,
    textContent?: string,
): HTMLAnchorElement {
    const AnchorCtor = globalThis.HTMLAnchorElement as unknown as new (
        attrs: Record<string, string | null>,
        text: string | undefined,
    ) => HTMLAnchorElement;

    return new AnchorCtor(attributes, textContent);
}

describe("registerDynamicLinkHandlers", () => {
    beforeEach(() => {
        vi.resetModules();
        getDynamicLinksQueryClient().clear();

        vi.stubGlobal(
            "HTMLAnchorElement",
            MockHTMLAnchorElement as unknown as typeof HTMLAnchorElement,
        );

        vi.stubGlobal("window", {
            location: {origin: "https://www.coral.ru"},
            open: vi.fn(),
            sessionStorage: new MemorySessionStorage(),
            setTimeout: globalThis.setTimeout.bind(globalThis),
            clearTimeout: globalThis.clearTimeout.bind(globalThis),
        } as unknown as Window);
    });

    afterEach(() => {
        getDynamicLinksQueryClient().clear();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it("does not log DynamicLinksError twice when strategy execution fails", async () => {
        const addEventListenerSpy = vi.fn();
        const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

        vi.stubGlobal("document", {
            addEventListener: addEventListenerSpy,
        } as unknown as Document);

        const {registerDynamicLinkHandlers} = await import("./register-link-handlers");

        registerDynamicLinkHandlers();

        expect(addEventListenerSpy).toHaveBeenCalledTimes(1);
        const registeredClickHandler = addEventListenerSpy.mock.calls[0]?.[1] as EventListener | undefined;
        expect(registeredClickHandler).toBeTypeOf("function");

        const anchor = createAnchor({
            "data-search-type": "onlyhotel",
        }, "Тестовая ссылка");

        const preventDefault = vi.fn();
        if (!registeredClickHandler) {
            throw new Error("Click handler was not registered");
        }

        registeredClickHandler({
            target: {
                closest: () => anchor,
            },
            preventDefault,
        } as unknown as Event);

        await Promise.resolve();
        await Promise.resolve();

        expect(preventDefault).toHaveBeenCalledTimes(1);
        expect(window.open).not.toHaveBeenCalled();
        expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
    });
});
