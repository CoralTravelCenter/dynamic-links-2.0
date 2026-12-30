import {afterEach, expect, it, vi} from "vitest";
import {startRedirect} from "./entry";

const landing = "https://www.coral.ru/sale/?to=egypt&utm_source=ad&gclid=1&qp=old";
afterEach(() => { vi.useRealTimers(); });

it("runs once per document, preserving the opaque qp and only campaign tags", async () => {
    const page = {};
    const navigate = vi.fn();
    const search = vi.fn(async () => "/packagetours/egypt/?qp=a%2Bb%3D&p=1");
    const start = () => startRedirect(page, landing, "package", search, navigate);
    await Promise.all([start(), start()]);
    await start();
    expect(search).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledExactlyOnceWith(
        "https://www.coral.ru/packagetours/egypt/?qp=a%2Bb%3D&p=1&utm_source=ad&gclid=1");
});

it.each(["//other.example/packagetours/x/?qp=q", "/onlyhotel/x/?qp=q", "/packagetours-x/?qp=q",
    "/packagetours/%2f..%2fother/?qp=q", "/packagetours/x/?qp=q&qp=q", "/packagetours/x/?p=1",
    "/sale/?qp=q", "https://name@www.coral.ru/hotels/x/?qp=q", null])(
    "falls back on an invalid target or empty search %#", async url => {
        const navigate = vi.fn();
        await startRedirect({}, landing, "package", async () => url, navigate);
        expect(navigate).toHaveBeenCalledExactlyOnceWith("https://www.coral.ru/?utm_source=ad&gclid=1");
    });

it("does not accept an encoded alias of the current landing page", async () => {
    const navigate = vi.fn();
    await startRedirect({}, "https://www.coral.ru/hotels/promo/", "onlyhotel",
        async () => "/hotels/%70romo?qp=q", navigate);
    expect(navigate).toHaveBeenCalledExactlyOnceWith("https://www.coral.ru/");
});

it("ignores a late success after one timeout fallback", async () => {
    vi.useFakeTimers();
    const navigate = vi.fn();
    const pending = startRedirect({}, landing, "onlyhotel", () =>
        new Promise(resolve => setTimeout(() => resolve("/onlyhotel/x/?qp=q"), 10001)), navigate);
    await vi.advanceTimersByTimeAsync(10000);
    await pending;
    await vi.advanceTimersByTimeAsync(100);
    expect(navigate).toHaveBeenCalledExactlyOnceWith("https://www.coral.ru/?utm_source=ad&gclid=1");
});
