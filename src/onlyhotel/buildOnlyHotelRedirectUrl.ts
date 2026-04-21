import {REDIRECT_SERVICE_DEFAULTS} from "../constants";
import {RedirectionResult} from "../shared/api/types";
import {buildRedirectUrl} from "../shared/lib/buildRedirectUrl";

export function buildOnlyHotelRedirectUrl(result: Partial<RedirectionResult>): string {
    return buildRedirectUrl(result, REDIRECT_SERVICE_DEFAULTS.onlyHotel);
}
