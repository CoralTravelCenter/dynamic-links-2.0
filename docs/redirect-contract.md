# Redirect Contract

Этот файл фиксирует текущий клиентский контракт для финальной ссылки после `PriceSearchEncrypt`.

## 1. Что приходит с backend

`PriceSearchEncrypt` может вернуть:

- `redirectionUrl`
- `queryParam`
- `redirectionUrlWithQueryParam`

Текущий клиентский приоритет:

1. Если есть `redirectionUrlWithQueryParam`, используем его как источник истины.
2. Если его нет, собираем URL из `redirectionUrl + "?" + queryParam`.

## 2. Что клиент добавляет сам

После backend URL клиент всегда дописывает service params из defaults.

Ключи service params описаны в [constants.ts](/Users/mike/Documents/GitHub/dynamic-links-2.0/src/constants.ts):

| Semantic key | Query key | Комментарий |
| --- | --- | --- |
| `productType` | `p` | TODO |
| `w` | `w` | TODO |
| `s` | `s` | TODO |
| `ws` | `ws` | TODO |

## 3. Defaults по режимам

Текущие значения:

| Mode | productType | w | s | ws |
| --- | --- | --- | --- | --- |
| `onlyHotel` | `2` | `0` | `0` | - |
| `package` | `1` | `0` | `0` | `10` |

## 4. Где это используется в коде

- сборка финального URL: [buildRedirectUrl.ts](/Users/mike/Documents/GitHub/dynamic-links-2.0/src/shared/lib/buildRedirectUrl.ts)
- defaults и mapping query keys: [constants.ts](/Users/mike/Documents/GitHub/dynamic-links-2.0/src/constants.ts)
- onlyhotel wrapper: [buildOnlyHotelRedirectUrl.ts](/Users/mike/Documents/GitHub/dynamic-links-2.0/src/onlyhotel/buildOnlyHotelRedirectUrl.ts)
- package wrapper: [buildPackageRedirectUrl.ts](/Users/mike/Documents/GitHub/dynamic-links-2.0/src/package/buildPackageRedirectUrl.ts)

## 5. Что ещё можно дописать

- откуда взялись значения `p/w/s/ws`
- какие из них обязательны для каждого режима
- что изменится, если backend начнёт возвращать эти service params сам
