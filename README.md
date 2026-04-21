# Dynamic Links 2.0

Userscript/runtime для динамических ссылок поиска на `coral.ru`.
Проект читает `data-*` атрибуты у ссылок, превращает их в search intent, делает нужную цепочку B2C API запросов и открывает итоговый redirect URL.

## Стек

- Vite
- TypeScript
- `vite-plugin-monkey` для dev userscript режима
- нативный `fetch` для HTTP transport
- `@tanstack/query-core` для in-memory query cache и orchestration
- `vitest` для базовых unit-тестов

## Команды

- `npm run dev` — локальный playground
- `npm run dev:monkey` — userscript dev режим на живом сайте
- `npm run build` — production build core runtime
- `npm run build:monkey` — сборка userscript
- `npm run test` — unit-тесты

## Архитектура

### Runtime слои

- `src/widget` — production entrypoint
- `src/monkey` — dev userscript runtime
- `src/app` — регистрация кликов и registry search strategies
- `src/shared` — transport, query cache, persistence, errors, общие helpers
- `src/onlyhotel` — domain use-case для onlyhotel
- `src/package` — domain use-case для package

### Текущий pipeline

`a[data-search-type] -> search strategy -> extract params -> use-case -> query wrapper -> B2C API -> redirect URL -> window.open`

### Functional Core / Imperative Shell

- чистые функции: parser, normalizers, payload builders, request builders, redirect builders
- imperative shell: DOM click listener, `fetch`, query orchestration, `window.open`, error reporting
- стратегия поиска связывает чистую domain-логику с runtime execution, но не содержит transport-кода

### Default Search Contract

Если часть поисковых атрибутов не указана в разметке, runtime применяет единый default contract:

- `data-search-period`
  если указан, используется как приоритетный источник дат поиска
- `data-search-depth-days`
  если `data-search-period` не указан, поиск стартует через `14` дней от текущей даты
- `data-search-nights`
  если не указан, используется `7` ночей
- туристы
  если не указаны отдельно, используется `2` взрослых туриста

Итоговое правило:

- `period` имеет приоритет над `depth-days`
- при отсутствии `period` и `depth-days` старт поиска = `today + 14 days`
- при отсутствии `nights` используется `7`
- при отсутствии room/passenger overrides используется `2 adults`

## Markup Contract

### Канонические `data-search-*`

| Attribute | Тип | Формат | Комментарий |
| --- | --- | --- | --- |
| `data-search-type` | enum | `onlyhotel` \| `package` | Определяет search strategy |
| `data-search-destination` | CSV string | `Турция,Египет` | Список стран и/или точечных отелей |
| `data-search-period` | period tuple | `["2026-08-01", "2026-08-08"]` | Канонический формат периода |
| `data-search-depth-days` | integer | `14` | Используется, если `period` не задан |
| `data-search-nights` | integer | `7` | Количество ночей |
| `data-search-passengers` | JSON array | `[{"passengerType":0,"age":35}]` | Переопределяет дефолтных туристов |

### Канонические filter-атрибуты

Общие правила:

- multi-select: CSV строка
- single-select: одно значение
- range: `min-max`
- если атрибут не указан, фильтр не применяется

| Attribute | Тип | Допустимые значения |
| --- | --- | --- |
| `data-search-filter-stars` | multi-select | `5`, `4`, `3`, `2` |
| `data-search-filter-hotel-kinds` | multi-select | `special`, `boutique`, `cruise` |
| `data-search-filter-meal-types` | multi-select | `ultra-all-inclusive`, `all-inclusive`, `full-board`, `half-board`, `breakfast`, `no-meals`, `special-meals` |
| `data-search-filter-concepts` | multi-select | `spa`, `elite-service`, `starway-award`, `adults-only`, `deluxe`, `excursions`, `coral-family-club`, `coral-group-hotels`, `aquapark` |
| `data-search-filter-price` | range | `100000-250000` |
| `data-search-filter-beach-distance` | single-select | `50m`, `250m`, `500m` |
| `data-search-filter-airport-distance` | single-select | `30km`, `60km`, `90km` |
| `data-search-filter-beach-types` | multi-select | `pebble`, `sand`, `platform`, `pebble-and-sand`, `rocky` |
| `data-search-filter-water-entry` | multi-select | `pebble`, `sand`, `pebble-and-sand`, `rocky` |
| `data-search-filter-beach-ownership` | multi-select | `private`, `public`, `private-in-public` |
| `data-search-filter-water-features` | multi-select | `slides`, `child-slides`, `adult-pool`, `heated-pool`, `indoor-pool` |
| `data-search-filter-kids-features` | multi-select | `mini-club`, `kids-animation`, `kids-pool`, `kids-menu`, `kids-corner`, `potty`, `playground`, `high-chair`, `stroller`, `crib`, `nanny` |

### Legacy / Fallback

Эти атрибуты поддерживаются для совместимости, но не являются целевым публичным контрактом:

| Attribute | Статус | Комментарий |
| --- | --- | --- |
| `data-search-filter` | legacy | Старый JSON/JSON-ish фильтр-объект |
| `data-search-filter-tags` | legacy | Смешанный список старых tag-токенов |
| `data-search-pearson` | legacy alias | Старое имя для `data-search-passengers` |
| `data-search-period="YYYY-MM-DD..YYYY-MM-DD"` | legacy format | Компактный формат периода всё ещё поддерживается |

### Эталонные примеры

`onlyhotel` minimal:

```html
<a
  href="#"
  data-search-type="onlyhotel"
  data-search-destination="Турция"
  data-search-period='["2026-08-01", "2026-08-08"]'
  data-search-nights="7"
>
```

`package` minimal:

```html
<a
  href="#"
  data-search-type="package"
  data-search-destination="Египет"
  data-search-depth-days="14"
>
```

`package` with filters:

```html
<a
  href="#"
  data-search-type="package"
  data-search-destination="ОАЭ"
  data-search-period='["2026-09-10", "2026-09-17"]'
  data-search-filter-stars="5,4"
  data-search-filter-meal-types="ultra-all-inclusive,all-inclusive"
  data-search-filter-concepts="coral-family-club"
  data-search-filter-price="100000-250000"
  data-search-filter-beach-ownership="private"
>
```

`custom passengers`:

```html
<a
  href="#"
  data-search-type="onlyhotel"
  data-search-destination="Турция"
  data-search-period='["2026-08-15", "2026-08-22"]'
  data-search-passengers='[{"passengerType":0,"age":35},{"passengerType":0,"age":33},{"passengerType":1,"age":8}]'
>
```

### Что важно

- `monkey` отделен от production build по `mode`
- transport не знает бизнес-логики
- `onlyhotel` и `package` имеют отдельные use-case цепочки и отдельные API-контракты
- `package` request payloads и default departure вынесены в чистые builders
- query cache централизован и частично персистится в `sessionStorage`
- `onlyflight` пока не реализован, но архитектурная точка расширения уже подготовлена через registry search strategies

## Ключевые файлы

- [src/app/register-link-handlers.ts](/Users/mike/Documents/GitHub/dynamic-links-2.0/src/app/register-link-handlers.ts) — общий click listener
- [src/app/search-strategies.ts](/Users/mike/Documents/GitHub/dynamic-links-2.0/src/app/search-strategies.ts) — registry search type -> strategy
- [src/shared/runtime/executeSearchStrategy.ts](/Users/mike/Documents/GitHub/dynamic-links-2.0/src/shared/runtime/executeSearchStrategy.ts) — единый imperative executor
- [src/shared/api/client.ts](/Users/mike/Documents/GitHub/dynamic-links-2.0/src/shared/api/client.ts) — единый HTTP client
- [src/shared/query/fetchQuery.ts](/Users/mike/Documents/GitHub/dynamic-links-2.0/src/shared/query/fetchQuery.ts) — общий query wrapper
- [src/shared/query/persister.ts](/Users/mike/Documents/GitHub/dynamic-links-2.0/src/shared/query/persister.ts) — sessionStorage persistence
- [src/shared/lib/linkSearchParams.ts](/Users/mike/Documents/GitHub/dynamic-links-2.0/src/shared/lib/linkSearchParams.ts) — общий parser ссылок
- [src/package/buildPackageRequestPayloads.ts](/Users/mike/Documents/GitHub/dynamic-links-2.0/src/package/buildPackageRequestPayloads.ts) — package request builders
- [src/onlyhotel/getOnlyHotelRedirectUrl.ts](/Users/mike/Documents/GitHub/dynamic-links-2.0/src/onlyhotel/getOnlyHotelRedirectUrl.ts) — use-case onlyhotel
- [src/package/getPackageRedirectUrl.ts](/Users/mike/Documents/GitHub/dynamic-links-2.0/src/package/getPackageRedirectUrl.ts) — use-case package
- [src/markup.html](/Users/mike/Documents/GitHub/dynamic-links-2.0/src/markup.html) — ручные сценарии для playground/ручного тестирования

## Тестовая стратегия

- unit:

- parser/search params
- payload builders
- request builders
- query persistence

- smoke/integration:

- strategy execution для `onlyhotel` и `package`
- error path для `DynamicLinksError`
- query cache reuse и sessionStorage persistence
- single-log поведение registry

Это сделано намеренно: быстрые unit-тесты фиксируют чистый архитектурный фундамент, а smoke-тесты страхуют orchestration и runtime shell.
