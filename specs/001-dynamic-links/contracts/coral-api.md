# Coral B2C — рабочий контракт

Публичный POST с JSON относительно /endpoints на www.coral.ru. Для туров префикс PackageTourHotelProduct, для проживания OnlyHotelProduct. Источник — [наблюдения R1–R11](../research.md). Это проверенные примеры, обязательность всех полей не установлена.

| Метод | Запрос | Что использовать |
| --- | --- | --- |
| ListArrivalLocations | text, для тура также departureLocations | result.locations, проверять id, type, name, friendlyUrl и родителя |
| ListAvailableDates, ListAvailableNights | Тур, локации и для ночей даты с режимом полёта | Подсказки календаря. Не обязательны для проверенных прямых поисков |
| PriceSearchList | Обёртка ниже | result.products[].hotel и связанные offers[] |
| PriceSearchEncrypt | Сами итоговые критерии без обёртки | result.redirectionUrlWithQueryParam либо redirectionUrl и queryParam |

Пример прямой пробы тура без дополнительных фильтров:

```json
{
  "searchCriterias": {
    "reservationType": 1,
    "departureLocations": [{"id":"2671-5","type":5,"friendlyUrl":"moskva"}],
    "arrivalLocations": [{"id":"12-0","type":0,"friendlyUrl":"egipet"}],
    "beginDates": ["2027-01-11","2027-01-24"],
    "nights": [{"value":7}],
    "flightType": 0,
    "datePickerMode": 0,
    "roomCriterias": [{"passengers":[{"age":20,"passengerType":0},{"age":20,"passengerType":0}]}],
    "paging": {"pageNumber":1,"pageSize":20,"sortType":0},
    "imageSizes": [4],
    "additionalFilters": []
  },
  "notIncludeFilters": true,
  "searchSource": 2,
  "getOnlyTopHotels": false,
  "dontSearchTopHotels": true
}
```

- Для тура на одну дату обе границы совпадают. flightType 0 запрашивает чартерную категорию, но не гарантирует рейс, 2 снимает ограничение. Не кодировать regular как 1 без проверки R3.
- Для проживания reservationType 2, без departureLocations, datePickerMode и flightType. Например, beginDates 2027-01-15 и 2027-01-22, nights содержит только value 7.
- Взрослый по умолчанию имеет passengerType 0 и age 20. Для ребёнка использовать passengerType 1 и его возраст. Не терять возраст взрослых из Widget.
- Цена — фильтр type 15 с values, содержащим id равный пустой строке и value вида 170000-2000000. При available=true добавлять 2 в группу 21, при instant=true добавлять 1. Если обе опции выключены, не передавать пустую группу. Проверить фактическое снятие фильтра после перехода. Не ограничивать список стран первым регионом.
- Проверять HTTP, meta.statusCode и структуру result. При успехе с признаками завершённого поиска (searchCriterias и availableSortTypes) наблюдалось отсутствие products для пустой выдачи. Не трактовать произвольный пустой объект, неверные даты, повреждённые offers или ошибку поставщика как пустую выдачу.
- Читать price.amount и price.currency одного offer. Для тура сверять flight.flightDate и flight.tourDays с критериями и отображаемыми ночами. Для проживания — checkInDate, checkOutDate и stayNights. Не выводить минимум по всей выдаче из одной страницы. Если ответ нельзя классифицировать, завершить с ошибкой.

Перед Encrypt зафиксировать полные критерии кратчайшего подтверждённого диапазона относительного тура либо полного актуального фиксированного периода. Сохранить все локации, ночи, рейсы, пассажиров и фильтры. Серверный qp непрозрачен. Для p/w/s/ws исходная точка — [текущая сборка](../../../docs/redirect-contract.md). Проверить расхождения ws для отелей и s после фильтрации отдельно. Переход подчиняется [правилам URL](url-parameters.md).

## Календарь и номера

ListAvailableDates возвращает result.dates с date и flightType. В ListAvailableNights передаются departureLocations, arrivalLocations, beginDates, flightType и calculateAvailableNightRanges. Для одной даты повторить её дважды. result.nights[].value описывает длительности на уровне запроса. nightRanges — группы для интерфейса. Ни один проверенный режим не дал матрицы дата × ночи. Не исключать все даты по отсутствию группы.

| Условие | type | values[].id и value |
| --- | --- | --- |
| Наличие мест | 21 | 2 |
| Моментальное подтверждение | 21 | 1, допускается вместе с 2 в одной группе |
| Пять звёзд | 2 | 5 |
| AI, UAI | 5 | 2, 1 соответственно |
| Аквапарк | 3 | 57 |
| Регион | 4 | Не добавлять первую страну автоматически при нескольких странах |

Проверять offer.availability и offer.rooms[].stopSale, isInstantConfirmation. Наблюдалось availability=1, остальные коды неизвестны. Для расшифровки roomKey и mealKey использовать словари rooms и meals ответа. Для дополнительных категорий roomAlternatives.roomKeys не гарантирует наличие или цену. Нельзя устанавливать причину пустоты без отдельного признака.

## POST /endpoints/PackageTourFlightProduct/Search

Только для пакетного предложения. Наблюдаемый первый запрос после выбора номера:

```json
{"offerIds":["<offerId из PriceSearchList>"],"searchedFlightType":null}
```

С тем же offerId прямой запрос работал без предварительного Encrypt. Для Катара интерфейс повторял запрос с searchedFlightType=0. Не переносить автоматически числовую семантику из календаря, поиска тура или сегмента.

1. Сверить selectedHotelRoom с датами, длительностью и размещением. flightTypeTabs.charter и regular содержат isActive и isEnable. Активность вкладки не гарантирует наличие мест.
2. Для departureFlights и returnFlights проверить даты и общие groupKeys. Не сочетать произвольные рейсы. Для сегментов читать flightType, для маршрута connectionCount, для предложения рейса leftAllotment. Семантика специальных значений остатка не подтверждена.
3. По общему ключу читать offerPrices[key].totalAmount и currency. Не складывать цены отдельных сегментов. Сопоставить с offer.price того же варианта. Сохранить обе суммы. Для одинаковых условий и валюты RUB сравнивать абсолютную разницу в копейках с 1000 включительно. При превышении перепроверить соответствие. Выход за ценовой фильтр автоматически не принимать. Основная цена из PriceSearchList. Отсутствие общей группы не подтверждает перелёт.
4. Пустые списки при успешном ответе, ошибка транспорта и неполная структура имеют разные состояния. Проверка одного offerId не характеризует всю страну. expireDate и expireTimeInSeconds (наблюдалось около часа) относятся к результату поиска перелётов. Это не срок действия рекламной ссылки и не разрешение на повторное использование цены.

Для тура на один отель проверка обязательна, для списка проверять до трёх кандидатов, для географической выдачи допустим пропуск. Для Only Hotel не вызывать. Не повторять автоматически запросы цены. Строгий regular отложен.
