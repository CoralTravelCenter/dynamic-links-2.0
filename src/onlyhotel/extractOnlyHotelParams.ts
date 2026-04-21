import type {OnlyHotelSearchParams} from "../shared/domain/types";
import {asOnlyHotelSearchParams, extractLinkSearchParams} from "../shared/lib/linkSearchParams";

/**
 * Извлекает параметры OnlyHotel из data-атрибутов ссылки.
 * Правило: если указан period — depth игнорируем, а nights учитываем всегда.
 */
export function extractOnlyHotelParams(target: HTMLAnchorElement): OnlyHotelSearchParams {
    return asOnlyHotelSearchParams(extractLinkSearchParams(target));
}
