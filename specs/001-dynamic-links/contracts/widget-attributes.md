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

Сохранить прежние filter и filter-tags, порядок объединения с явными атрибутами и отображение токенов из src/constants.ts и src/shared/lib/linkSearchParams.ts. Для новых параметров Redirect не вводить автоматически новые HTML-атрибуты.

| Суффикс data-search-filter- | Redirect |
| --- | --- |
| stars | stars |
| meal-types | meal |
| price | price |
| concepts | concepts |
| hotel-kinds | hotelKinds |
| beach-distance | beachDistance |
| beach-types | beachTypes |
| water-entry | waterEntry |
| beach-ownership | beachOwnership |
| water-features | waterFeatures |
| kids-features | kidsFeatures |

Принадлежность пляжа допускает private, public, private-in-public. Значения остальных фильтров берутся из действующего словаря Widget без переименования токенов.

**Совместимость по ТЗ 1.3.** Для Only Hotel адаптер Widget сохраняет точные даты заезда и выезда даже при отличии длительности от значения по умолчанию. Окно возможных заездов применяется к Redirect. Существующие форматы, обработка клика и новая вкладка остаются прежними. Общая календарная дата — Europe/Moscow.
