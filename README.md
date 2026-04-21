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
