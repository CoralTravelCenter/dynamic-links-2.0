import {PackageSearchParams} from "../shared/domain/types";
import {asPackageSearchParams, extractLinkSearchParams} from "../shared/lib/linkSearchParams";

/**
 * Извлекает параметры поиска PackageTour из атрибутов HTML элемента
 *
 * @param target - HTML anchor элемент с data атрибутами
 * @returns Объект с параметрами поиска PackageTour
 * @throws Error если обязательный атрибут destination отсутствует или невалидный
 */
export function extractPackageParams(target: HTMLAnchorElement): PackageSearchParams {
    return asPackageSearchParams(extractLinkSearchParams(target));
}
