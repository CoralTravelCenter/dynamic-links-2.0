export interface HostReactAppReadyOptions {
    intervalMs?: number;
    timeoutMs?: number;
}

const DEFAULT_INTERVAL_MS = 500;
const DEFAULT_TIMEOUT_MS = 15_000;

function createHostReadyTimeoutError(selector: string, timeoutMs: number): Error {
    return new Error(
        `DynamicLinks: host app was not ready within ${timeoutMs}ms for selector "${selector}"`,
    );
}

export async function hostReactAppReady(
    selector = "#__next > div",
    options: HostReactAppReadyOptions = {},
): Promise<HTMLElement> {
    const {
        intervalMs = DEFAULT_INTERVAL_MS,
        timeoutMs = DEFAULT_TIMEOUT_MS,
    } = options;

    return new Promise<HTMLElement>((resolve, reject) => {
        const startedAt = Date.now();
        let timerId = 0;

        const waiter = () => {
            const hostElement = document.querySelector<HTMLElement>(selector);

            if (hostElement?.getBoundingClientRect().height) {
                resolve(hostElement);
                return;
            }

            if (Date.now() - startedAt >= timeoutMs) {
                reject(createHostReadyTimeoutError(selector, timeoutMs));
                return;
            }

            timerId = window.setTimeout(waiter, intervalMs);
        };

        waiter();

        return () => window.clearTimeout(timerId);
    });
}
