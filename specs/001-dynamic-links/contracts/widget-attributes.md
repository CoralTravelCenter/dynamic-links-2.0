# Widget — совместимость

Сохранить [существующую разметку и словари](../../../README.md), DynamicLinksWidget.bootstrap, обработку клика по вложенному содержимому ссылки и открытие выдачи в новой вкладке с noopener,noreferrer. Не включать автоматический Redirect на обычных страницах. Сохранить обработку ошибок Widget отдельно от резервной навигации Redirect.

| Суффикс data-search- | Назначение |
| --- | --- |
| type | package или onlyhotel |
| destination | Строка имён стран и отелей через запятую, включая существующие русские названия |
| period | Пара строк дат в JSON или прежний формат с двумя точками |
| depth-days | Целое смещение при отсутствии периода |
| nights | Сохранить целое значение. Для тура разбирать весь список или диапазон вместо усечения до первого числа |
| passengers | Массив объектов passengerType и age, поддержать прежнее имя pearson |

Сохранить прежние filter и filter-tags, порядок объединения с явными атрибутами и отображение токенов из src/constants.ts и src/shared/lib/linkSearchParams.ts. Таблица ниже описывает действующие атрибуты и их соответствие будущему Redirect.

| Суффикс data-search-filter- | Redirect |
| --- | --- |
| stars | stars |
| meal-types | meal |
| price | price |
| concepts | concepts |
| hotel-kinds | hotelKinds |
| beach-distance | beachDistance |
| airport-distance | airportDistance |
| beach-types | beachTypes |
| water-entry | waterEntry |
| beach-ownership | beachOwnership |
| water-features | waterFeatures |
| kids-features | kidsFeatures |

Полный [словарь значений](../../../docs/filter-map.md) сохраняет прежние токены и разделяет действующие и проектные варианты. Дополнительные категории и концепции расширяют существующие атрибуты. Множественные значения записываются через запятую. У цены один диапазон, у каждого расстояния одно значение.

### Предложения для новых атрибутов

Включать только после проверки контракта. У каждого варианта те же значения и ограничения, что в [Redirect](url-parameters.md). Не создавать атрибуты автоматически по любому ключу URL.

| Атрибут Widget (проект) | Ключ Redirect |
| --- | --- |
| `data-search-filter-city-distance` | cityDistance |
| `data-search-filter-hotel-services` | hotelServices |
| `data-search-filter-room-features` | roomFeatures |
| `data-search-filter-room-types` | roomTypes (для Only Hotel отложен) |
| `data-search-filter-options` | options |
| `data-search-filter-promotions` | promotions (до проверки недоступен) |
| `data-search-filter-available` | available |
| `data-search-filter-instant` | instant |
| `data-search-sort` | sort |

Сохранять прежние настройки при отсутствии новых атрибутов. Недоступное явное условие завершает поиск штатной ошибкой Widget. Не открывать выдачу со снятым ограничением. Обработка динамических значений не запускает поиск до клика.

В проекте ТЗ 1.6 сохраняется чтение `data-search-filter-price` и прежнего формата вилки. Для тура проверить границы в рублях. Для Only Hotel до разрешения расхождений R17 и R19 явная цена или тип номера дают штатную ошибку после клика. Не менять разметку и не подставлять проживание без заданного ограничения. Перед выпуском отдельно проверить прежние кнопки с ценой и без неё. Резервный атрибут акций не активировать.

**Совместимость по ТЗ 1.6.** Для Only Hotel адаптер Widget сохраняет точные даты заезда и выезда даже при отличии длительности от значения по умолчанию. Окно возможных заездов применяется к Redirect. Существующие форматы, обработка клика и новая вкладка остаются прежними. Общая календарная дата — Europe/Moscow.
