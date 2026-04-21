import {Filter} from "../domain/types";

interface CreateFilterTemplateParams {
    type: number;
    ids: string | string[];
    value?: string;
    providers?: string[] | null;
    parentId?: string;
    parentProviders?: string[] | null;
}

export function createFilterTemplate(params: CreateFilterTemplateParams): Filter {
    const ids = Array.isArray(params.ids) ? params.ids : [params.ids];

    return {
        type: params.type,
        values: ids.map((id, index) => ({
            id,
            value: ids.length === 1 && index === 0 ? params.value ?? id : id,
            parent: null,
        })),
        providers: params.providers ?? null,
        ...(params.parentId
            ? {
                parent: [
                    {
                        id: params.parentId,
                        value: params.parentId,
                        parent: null,
                        providers: params.parentProviders ?? [],
                    },
                ],
            }
            : {}),
    };
}
