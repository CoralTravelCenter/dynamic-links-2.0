export interface DynamicLinksErrorContext {
    scope: string;
    action?: string;
    searchType?: string;
    details?: Record<string, unknown>;
}

export interface DynamicLinksError extends Error {
    code: string;
    context: DynamicLinksErrorContext;
}

export function isDynamicLinksError(error: unknown): error is DynamicLinksError {
    return error instanceof Error
        && error.name === "DynamicLinksError"
        && "code" in error
        && (error as DynamicLinksError).code === "DL_RUNTIME_ERROR";
}

function extractMessage(error: unknown): string {
    if (error instanceof Error && error.message) {
        return error.message;
    }

    return "Unexpected error";
}

export function normalizeDynamicLinksError(
    error: unknown,
    context: DynamicLinksErrorContext,
): DynamicLinksError {
    const normalized = new Error(extractMessage(error)) as DynamicLinksError;
    normalized.name = "DynamicLinksError";
    normalized.code = "DL_RUNTIME_ERROR";
    normalized.context = context;

    if (error instanceof Error && error.stack) {
        normalized.stack = error.stack;
    }

    if (error instanceof Error && "cause" in error) {
        (normalized as Error & {cause?: unknown}).cause = (error as Error & {cause?: unknown}).cause;
    }

    return normalized;
}

export function reportDynamicLinksError(
    error: unknown,
    context: DynamicLinksErrorContext,
): DynamicLinksError {
    const normalized = normalizeDynamicLinksError(error, context);

    console.error(
        `[DynamicLinks:${normalized.code}] ${normalized.message}`,
        {
            context: normalized.context,
            cause: (normalized as Error & {cause?: unknown}).cause,
        },
    );

    return normalized;
}
