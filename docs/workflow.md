# Наскрізний приклад: від заявки до завершеного замовлення

Приклад призначений для локального середовища або Swagger. Усі шляхи нижче починаються з `/api/v1`. Значення `<...Id>` замініть ідентифікаторами попередніх відповідей. Для JSON-запитів передавайте `Content-Type: application/json`; для ERP у цьому прикладі — `Authorization: Bearer <accessToken>`. Браузер може замість заголовка використовувати HttpOnly AccessToken cookie з `credentials: 'include'`. Refresh доступний лише через cookie; CLI має зберігати й оновлювати cookie jar та надсилати `X-CSRF-Protection: 1` для mutation-запитів із cookies.

Це послідовність окремих HTTP-операцій, не одна спільна транзакція. Кожен крок зберігається окремо; транзакційні гарантії діють у межах конкретних команд.

## 1. Увійти до ERP

Першого адміністратора створюють змінні BOOTSTRAP_ADMIN_EMAIL/PASSWORD; дивіться [operations.md](operations.md). Публічного signup немає.

```http
POST /api/v1/auth/login

{"email":"admin@example.com","password":"<ваш пароль>"}
```

Відповідь 200:

```json
{"accessToken":"<JWT>","tokenType":"Bearer","expiresIn":900,"refreshExpiresIn":2592000}
```

Login також встановлює HttpOnly AccessToken і RefreshToken cookies. У Swagger можна користуватися ними автоматично або вставити JWT у Bearer Authorize. `GET /api/v1/auth/me` поверне id, актуальну роль та email. Після expiry access (типово 15 хвилин) POST `/api/v1/auth/refresh` із refresh cookie видає нову пару; absolute session lifetime — 30 днів. POST `/api/v1/auth/logout` відкликає сесію й очищує cookies. Зміна пароля або деактивація інвалідовують попередні сесії. У браузері використовуйте credentials: include; повні правила Origin/rotation — у README.

## 2. Підготувати каталог

Адміністратор або менеджер створює довідники. Порядок важливий через перевірку посилань.

```http
POST /api/v1/material-categories

{"name":"Полотна"}
```

```http
POST /api/v1/materials

{"sku":"CANVAS-001","name":"Біле матове полотно","categoryId":"<categoryId>","unit":"m2","defaultPurchasePrice":"50.00"}
```

```http
POST /api/v1/services

{"code":"INSTALL","name":"Монтаж полотна","unit":"m2","defaultSalePrice":"50.00","defaultLaborCost":"20.00"}
```

```http
POST /api/v1/catalog-items

{
  "code":"CEILING-WITH-INSTALL",
  "name":"Стеля з монтажем",
  "unit":"m2",
  "salePrice":"200.00",
  "calculationBasis":"area",
  "materials":[{"materialId":"<materialId>","quantityPerUnit":"1.0000"}],
  "services":[{"serviceId":"<serviceId>","quantityPerUnit":"1.0000"}]
}
```

Кожен POST повертає 201 і створений документ з id/createdAt/updatedAt. Для матеріалу, роботи й позиції каталогу isActive типово true. Код/артикул унікальні; повторний create із тим самим кодом поверне 409. Деактивація — PATCH `{"isActive":false}`. Можна отримати активний каталог через `GET /api/v1/catalog-items?isActive=true&sortBy=name&sortOrder=asc`.

У цьому прикладі планова собівартість одиниці — 50 + 20 = 70 UAH. Значення quantityPerUnit додатні; однакові materialId/serviceId в одному відповідному масиві не допускаються.

## 3. Публічний калькулятор і заявка

На сайті токен не потрібен:

```http
POST /api/v1/public/calculations

{"items":[{"catalogItemId":"<catalogItemId>","areaM2":"20.0000"}]}
```

Відповідь 200:

```json
{
  "currency":"UAH",
  "items":[{"catalogItemId":"<catalogItemId>","name":"Стеля з монтажем","unit":"m2","quantity":"20.0000","unitPrice":"200.00","lineTotal":"4000.00"}],
  "totalAmount":"4000.00",
  "preliminary":true,
  "calculatedAt":"2026-12-07T09:00:00.000Z"
}
```

Для calculationBasis=perimeter передавайте perimeterM; для quantity — quantity. Manual-позиції та неактивні позиції не приймаються публічним калькулятором. items — 1–100 елементів. Ціни й totalAmount сервер не приймає від браузера.

```http
POST /api/v1/public/leads

{
  "contactName":"Олена",
  "contactPhone":"+380501234567",
  "roomDescription":"Одна кімната, орієнтовно 20 м²",
  "calculation":{"items":[{"catalogItemId":"<catalogItemId>","areaM2":"20.0000"}]}
}
```

Відповідь 201: `{"id":"<leadId>","status":"new"}`. Source встановлюється website, а snapshot рахується сервером повторно за актуальним каталогом. Тому після зміни ціни між двома запитами суми можуть різнитися. За потреби перед submit покажіть користувачу актуальний розрахунок. Внутрішні поля заявки публічна відповідь не розкриває.

## 4. Конвертувати заявку в замовлення

```http
POST /api/v1/leads/<leadId>/convert

{"city":"Київ","streetAddress":"Прикладна, 10","apartment":"12"}
```

Повертається 201 з order: id, згенерований number, customerId, leadId, stage=new, адреса й timestamps. Без customerId створюється новий клієнт, якщо заявка ще не має customerId. Якщо менеджер уже знайшов клієнта, передайте його customerId. Однаковий телефон не спричиняє автоматичного злиття клієнтів.

Повтор convert повертає той самий order; нові параметри повторного запиту не змінюють його. Заявка стає converted і більше не редагується звичайним PATCH. Lost lead не можна конвертувати.

Для ручного замовлення без заявки доступний POST `/api/v1/orders` із customerId, city, streetAddress. LeadId і number не передаються клієнтом.

## 5. Додати кімнату та замір

```http
POST /api/v1/orders/<orderId>/rooms

{"name":"Вітальня","roomType":"living_room","sortOrder":0}
```

```http
POST /api/v1/rooms/<roomId>/measurements

{
  "measuredAt":"2026-12-08T10:00:00.000Z",
  "shapeType":"rectangle",
  "geometry":{"vertices":[{"x":0,"y":0},{"x":4000,"y":0},{"x":4000,"y":5000},{"x":0,"y":5000}]},
  "shrinkagePercent":"0"
}
```

Сервер поверне version=1, areaM2="20.0000", perimeterM="18.0000", cornerCount=4, cuttingAreaM2="20.0000". measuredBy опційний і посилається на employee, не на user. Геометрія передається цілими міліметрами, по контуру, без повторення першої вершини. Новий POST створює нову незмінну версію; PATCH заміру відсутній.

При shrinkagePercent="7" формула лінійної усадки дає cuttingAreaM2="17.2980", а не 18.6000. Це MVP-припущення потрібно погодити з виробництвом. Розраховані площу, периметр і version передавати не можна — 400.

```http
POST /api/v1/orders/<orderId>/transitions

{"toStage":"measured","reason":"Заміри завершено"}
```

Перехід можливий, коли в замовленні є хоча б одна кімната й кожна має замір. Зміна етапу та історія з changedBy виконуються атомарно. `GET /orders/<orderId>/stage-history` поверне історію з пагінацією.

## 6. Створити та погодити кошторис

```http
POST /api/v1/orders/<orderId>/estimates

{}
```

Початкові значення: version=1, status=draft, currency=UAH, items=[], subtotal/totalAmount/estimatedCost=0. Перший кошторис створюється без додатної знижки; її додають після рядків.

```http
POST /api/v1/estimates/<estimateId>/items

{"catalogItemId":"<catalogItemId>","roomId":"<roomId>","quantity":"20.0000","sortOrder":0}
```

Повертається **весь кошторис**, а не тільки рядок. Snapshot містить назву, unitPrice="200.00", unitCost="70.00", lineTotal="4000.00". Планова собівартість — "1400.00". Зміна каталогу потім не змінює цей snapshot. Room має належати цьому order.

Для ручного рядка без catalogItemId потрібні name, unit, quantity, unitPrice, unitCost. Для каталожного рядка name/unit/price/cost бере сервер із каталогу; власні передані значення їх не перевизначають. PATCH `/estimates/<estimateId>/items/<itemId>` замінює весь рядок, тому знову передайте всі необхідні дані; каталожний рядок при такому редагуванні бере новий snapshot. DELETE рядка також повертає весь кошторис і доступний тільки для draft.

```http
PATCH /api/v1/estimates/<estimateId>

{"discountAmount":"100.00"}
```

Підсумок — "3900.00"; знижка не може перевищити subtotal.

```http
POST /api/v1/estimates/<estimateId>/accept

{}
```

Accept доступний для непорожнього draft або sent, який не прострочений. Повтор accept уже accepted версії поверне її без дублювання. Після accept редагування заблоковане. Для змін створіть нову версію, знову додайте її рядки та погодьте: попередня accepted стане superseded. Автоматичного копіювання рядків у нову версію немає.

```http
POST /api/v1/orders/<orderId>/transitions

{"toStage":"approved"}
```

Accept не переміщує order автоматично — це окрема команда. Після approved кімнати не редагуються й нові не додаються.

## 7. Працівники, бригада, виїзд

```http
POST /api/v1/employees

{"name":"Іван","phone":"+380671234567","position":"Монтажник"}
```

```http
POST /api/v1/teams

{"name":"Бригада 1","leaderId":"<employeeId>"}
```

```http
POST /api/v1/teams/<teamId>/members

{"employeeId":"<employeeId>","joinedAt":"2026-12-07T08:00:00.000Z"}
```

Employee може існувати без user. LeaderId сам по собі не створює team-member; членство додається окремо. Повторне активне членство тієї самої пари поверне 409. Leave зберігає історію; після нього можна створити нове членство.

```http
POST /api/v1/appointments

{"orderId":"<orderId>","type":"installation","startsAt":"2026-12-10T08:00:00.000Z","endsAt":"2026-12-10T12:00:00.000Z","teamId":"<teamId>"}
```

Потрібен teamId або employeeId; endsAt > startsAt. Це не бронювання з перевіркою конфліктів: перетин виїздів у календарі зараз не блокується. Список можна фільтрувати за orderId/teamId/employeeId/status/type; діапазон дат як query-фільтр не реалізований.

## 8. Виробництво та склад

```http
POST /api/v1/orders/<orderId>/transitions

{"toStage":"production"}
```

```http
POST /api/v1/production-jobs

{"orderId":"<orderId>","roomMeasurementId":"<measurementId>","materialId":"<materialId>","plannedAreaM2":"20.0000","assignedTo":"<employeeId>"}
```

Job створюється для approved/production/installation order; measurement має належати його кімнаті. Посилання на версію заміру незмінне. Запуск і завершення:

```http
POST /api/v1/production-jobs/<jobId>/status

{"status":"cutting"}
```

```http
POST /api/v1/production-jobs/<jobId>/complete

{"actualAreaM2":"20.5000"}
```

Complete дозволений із cutting або welding. Ready job більше не редагується. Complete не списує матеріал і не змінює order.stage.

```http
POST /api/v1/warehouses

{"name":"Основний склад"}
```

```http
POST /api/v1/stock-movements

{"warehouseId":"<warehouseId>","type":"receipt","items":[{"materialId":"<materialId>","quantity":"25.0000","unitCost":"50.00"}]}
```

```http
POST /api/v1/stock-movements/<receiptId>/post

{}
```

Створення movement робить лише draft; balance не змінюється до post. Списання для замовлення:

```http
POST /api/v1/stock-movements

{"warehouseId":"<warehouseId>","type":"issue","orderId":"<orderId>","teamId":"<teamId>","items":[{"materialId":"<materialId>","quantity":"20.5000","unitCost":"50.00"}]}
```

Проведіть issue через `POST /stock-movements/<issueId>/post`. Залишок — 4.5000 м² (рядок відповіді може не зберегти всі нульові десяткові знаки). Для receipt/issue/return кількість додатна; adjustment допускає від’ємну, але не нульову. Матеріал не дублюється в межах одного документа.

Post повторюється без подвійного списання. Якщо хоча б для однієї позиції бракує залишку, жодна не списується й документ залишається draft. Для виправлення проведеного руху — `POST /stock-movements/<id>/reverse`: створюється компенсуючий adjustment, а оригінал стає reversed. Зворотне списання також не може зробити баланс від’ємним. Реверсувати сам компенсуючий документ не можна.

Критичний поріг: POST `/warehouse-material-settings` з warehouseId/materialId/minimumQuantity; звіт `/reports/low-stock` включає balance=0 для налаштованих матеріалів без рухів. Одиниці кількості беруться з material.unit; конвертації між м², метрами та штуками немає.

## 9. Монтаж, виробіток і завершення

Переведіть order до installation командою transitions. Appointment змінює статус окремим PATCH; order.stage при цьому не змінюється.

```http
POST /api/v1/work-shifts

{"employeeId":"<employeeId>","startedAt":"2026-12-10T08:00:00.000Z"}
```

```http
POST /api/v1/work-logs

{"employeeId":"<employeeId>","orderId":"<orderId>","appointmentId":"<appointmentId>","serviceId":"<serviceId>","quantity":"20.0000","performedAt":"2026-12-10T12:00:00.000Z"}
```

Для ставки 20.00 сервер збереже rateSnapshot="20.00", amount="400.00". Робочий запис незмінний і не зміниться після редагування ставки каталогу. У працівника може бути тільки одна незакрита зміна.

```http
POST /api/v1/work-shifts/<shiftId>/close

{"endedAt":"2026-12-10T18:00:00.000Z"}
```

## 10. Оплата та фінансовий результат

```http
POST /api/v1/payments

{"orderId":"<orderId>","type":"payment","amount":"1000.00","method":"cash","status":"completed"}
```

Без status створюється pending; pending можна перевести в completed/failed/cancelled через POST `/payments/<paymentId>/status`. Якщо completed створено без paidAt, сервер поставить поточний момент. Успішні платежі не редагуються; виправлення — окремий refund.

```http
POST /api/v1/payments

{"orderId":"<orderId>","type":"refund","amount":"100.00","method":"cash","status":"completed"}
```

`GET /orders/<orderId>/payment-balance`:

```json
{"orderId":"<orderId>","currency":"UAH","acceptedTotal":"3900.00","paidAmount":"900.00","debtAmount":"3000.00","overpaidAmount":"0.00","hasAcceptedEstimate":true}
```

Refund не може перевищити чисті успішні оплати; конкурентні повернення серіалізуються. Загального idempotency key для POST /payments немає: після timeout спочатку звірте платежі, не повторюйте create автоматично. ExternalReference зараз є інформаційним полем, не унікальним ключем дедуплікації.

`GET /reports/order-financials` дасть plannedMarginAmount="2500.00" (3900 − 1400). Це планова маржа snapshot, а не результат за фактичними складськими витратами/зарплатою. Після зміни accepted estimate борг рахується від нової погодженої суми.

Перехід installation → completed завершує замовлення. Поточний workflow не вимагає нульового боргу, ready-статусу всіх jobs або completed-статусу всіх appointments; ці стани незалежні. Якщо потрібні такі обмеження, їх треба погодити й додати окремо.

## Переходи станів

| Ресурс | Дозволені операції |
|---|---|
| Order | new → measured → approved → production → installation → completed; cancelled із кожного незавершеного етапу; кінцеві стани не відкриваються повторно |
| Lead | status-команда задає new/contacted/qualified/lost для ще не converted; lost потребує причини; converted встановлює convert |
| Estimate | draft редагується; sent лише з draft і з рядками; rejected із draft/sent; accept із draft/sent; попередній accepted → superseded |
| Appointment | planned → en_route або in_progress; en_route → in_progress; in_progress → completed; cancelled із кожного незавершеного стану; при create DTO також дозволяє явний status |
| Production job | queued → cutting → welding; complete із cutting/welding → ready; cancelled із queued/cutting/welding |
| Stock movement | draft → posted → reversed; reversal — окремий posted adjustment |
| Payment | при create можливі визначені DTO статуси; status-команда лише pending → completed/failed/cancelled |
| Work shift | створення відкритої → close; повтор close — конфлікт |
| Media | pending → confirm → ready; повтор confirm ready повертає документ |

## Контент і файли

Контент створюється через ERP `/solutions`, `/portfolio`, `/testimonials`, `/faq`. isPublished типово false; публічний сайт читає тільки записи з true. Публікація — PATCH `{"isPublished":true}`, без окремої команди publish.

Приклад FAQ: POST `/faq` з `{"question":"Скільки триває монтаж?","answer":"Тривалість залежить від об’єкта.","sortOrder":0,"isPublished":true}`. `GET /public/faq?sortBy=sortOrder&sortOrder=asc` не потребує JWT. Не передавайте isPublished як public query-фільтр — 400.

Зображення портфоліо: створіть upload metadata → завантажте файл у S3 → confirm → додайте до portfolio.media масив `[{"mediaFileId":"<id>","sortOrder":0,"isCover":true}]`. Максимум одна cover-позиція й без повторних mediaFileId. Public download доступний тільки для ready-файла, на який посилається published portfolio. Order attachments не стають публічними від самого існування файла.

Деталі розгортання S3/CORS, помилки та діагностика — [operations.md](operations.md). Повні поля всіх DTO — [reference.md](reference.md).
