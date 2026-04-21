import {describe, expect, it} from "vitest";
import {REDIRECT_SERVICE_DEFAULTS} from "../../constants";
import {buildRedirectUrl} from "./buildRedirectUrl";

describe("buildRedirectUrl", () => {
    it("uses redirectionUrlWithQueryParam when backend returns a fully built URL", () => {
        expect(buildRedirectUrl({
            redirectionUrl: "/packagetours/moskva-to-egipet-tours/",
            redirectionUrlWithQueryParam: "/packagetours/moskva-to-egipet-tours/?qp=encoded",
            queryParam: "qp=stale-value",
        }, REDIRECT_SERVICE_DEFAULTS.package)).toBe(
            "/packagetours/moskva-to-egipet-tours/?qp=encoded&p=1&w=0&s=0&ws=10",
        );
    });

    it("falls back to redirectionUrl and queryParam when combined URL is absent", () => {
        expect(buildRedirectUrl({
            redirectionUrl: "https://www.coral.ru/search",
            queryParam: "encoded=onlyhotel",
        }, REDIRECT_SERVICE_DEFAULTS.onlyHotel)).toBe(
            "https://www.coral.ru/search?encoded=onlyhotel&p=2&w=0&s=0",
        );
    });
});
