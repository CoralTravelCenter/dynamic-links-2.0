import {ExtractedSearchParams, ResolvedSearchRequestParams} from "../domain/search";

export interface DynamicLinkSearchStrategy<
    TSearchParams extends ExtractedSearchParams = ExtractedSearchParams,
> {
    searchType: string;
    scope: string;
    extractParams: (target: HTMLAnchorElement) => TSearchParams;
    getRedirectUrl: (params: ResolvedSearchRequestParams) => Promise<string>;
}
