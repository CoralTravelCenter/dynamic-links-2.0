import {
    FILTERS,
    SEARCH_DEFAULTS,
} from "./constants";
import {
    ArrivalLocation,
    Filter,
    ParsedFilters,
    SearchPeriod,
} from "./shared/domain/types";

/**
 * Форматирует объект Date в строку формата YYYY-MM-DD
 *
 * @param date - Объект Date для форматирования
 * @returns Отформатированная строка даты в формате YYYY-MM-DD
 */
export function formatDate(date: Date): string {
    if (isNaN(date.getTime())) {
        throw new Error("Invalid date provided to formatDate");
    }
    return date.toISOString().split("T")[0];
}

/**
 * Преобразует объект фильтров (например { stars: ['5stars','4stars'], price: '0-150000' })
 * в массив Filter без клиентских дефолтов.
 */
export function addFilters(filtersObj: Record<string, any>): Filter[] {
    const result: Filter[] = [];

    if (!filtersObj || typeof filtersObj !== "object") {
        return result;
    }

    for (const [key, value] of Object.entries(filtersObj)) {
        const normalizedKey = key.toLowerCase();

        // массивы — набор конкретных ключей из FILTERS (например, stars)
        if (Array.isArray(value)) {
            for (const v of value) {
                const tpl = FILTERS[v.toLowerCase()];
                if (tpl) result.push(structuredClone(tpl));
            }
            continue;
        }

        // простые значения — подставляем в values[0].value, не мутируя словарь
        const template = FILTERS[normalizedKey];
        if (!template) continue;

        const filter = structuredClone(template);
        if (filter.values?.length) {
            filter.values[0].value = typeof value === "string" ? value : String(value);
        }
        result.push(filter);
    }

    return result;
}


/**
 * Безопасно парсит строку в целое число с fallback значением
 *
 * @param value - Строковое значение для парсинга
 * @param fallback - Значение по умолчанию, если парсинг не удался
 * @returns Распарсенное целое число или значение по умолчанию
 */
export function parseIntSafe(value: string | null, fallback: number): number {
    if (!value) return fallback;
    const parsed = parseInt(value, 10);
    return isNaN(parsed) ? fallback : parsed;
}

/**
 * Вычисляет даты начала и окончания поездки на основе глубины и продолжительности
 *
 * @param depth - Количество дней от сегодня до начала поездки
 * @param nights - Количество ночей для продолжительности поездки
 * @returns Кортеж содержащий [startDate, endDate] в формате YYYY-MM-DD
 * @throws Error если depth или nights невалидные
 */
export function calculateDates(depth: number | undefined, nights: number | undefined, today = moscowToday()): SearchPeriod {
    const start = addDays(today, depth ?? SEARCH_DEFAULTS.depthDays);
    return [start, addDays(start, nights ?? SEARCH_DEFAULTS.nights)];
}

const moscowDate = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Moscow", year: "numeric", month: "2-digit", day: "2-digit",
});

export function moscowToday(now = new Date()): string {
    return moscowDate.format(now);
}

// Calendar dates are advanced in UTC, independent of the visitor's time zone.
export function addDays(day: string, count: number): string {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day.startsWith("0000") || !Number.isSafeInteger(count)) {
        throw new Error("Invalid calendar input");
    }
    const date = new Date(day + "T00:00:00Z");
    if (formatDate(date) !== day) throw new Error("Invalid calendar date");
    date.setUTCDate(date.getUTCDate() + count);
    if (!(date.getUTCFullYear() >= 1 && date.getUTCFullYear() <= 9999)) {
        throw new Error("Date outside Coral range");
    }
    return formatDate(date);
}

/**
 * Фильтрует список ArrivalLocation, извлекая только те,
 * которые точно совпадают по имени с заданным списком,
 * и удаляет дубликаты по ID.
 *
 * @param responses
 *   Список ответов API, каждый из которых содержит массив locations.
 *
 * @param {string[]} requestedNames
 *   Список названий локаций, которые нужно найти (без учёта регистра и лишних пробелов).
 *
 * @returns {ArrivalLocation[]}
 *   Массив уникальных ArrivalLocation, у которых имя совпало с одним из requestedNames.
 */
export function filterUniqueMatchingHotels(
    responses: Array<{ result?: { locations?: ArrivalLocation[] } }>,
    requestedNames: string[]
): ArrivalLocation[] {
    if (!responses?.length || !requestedNames?.length) return [];

    const requestedSet = new Set(
        requestedNames.map(name => name.trim().toUpperCase()).filter(Boolean)
    );
    if (!requestedSet.size) return [];

    const uniqueMap = new Map<string, ArrivalLocation>();

    for (const response of responses) {
        for (const location of response?.result?.locations || []) {
            const normalizedName = location.name.trim().toUpperCase();
            if (requestedSet.has(normalizedName)) {
                uniqueMap.set(location.id, location);
            }
        }
    }

    return [...uniqueMap.values()];
}


function normalizeJsonish(input: string): string {
    let s = input.replace(/'/g, '"');
    s = s.replace(/([{,]\s*)([A-Za-z0-9_]+)\s*:/g, '$1"$2":');
    return s;
}

export function parseFilters(filtersAttr: string | null): ParsedFilters {
    if (!filtersAttr) return null;
    try {
        return JSON.parse(filtersAttr);
    } catch {
    }
    try {
        return JSON.parse(normalizeJsonish(filtersAttr));
    } catch {
    }
    return {raw: filtersAttr};
}
