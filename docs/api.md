# REST API та контракти

Базовий шлях `/api/v1`; JSON camelCase. Повний актуальний контракт доступний у `/docs`, `/docs-json` та збережений у [openapi.json](openapi.json).

Практичний приклад інтеграції — [workflow.md](workflow.md), покрокове налаштування — [operations.md](operations.md), усі HTTP-операції та поля — [reference.md](reference.md). У цьому файлі зібрані спільні правила; умови конкретних бізнес-команд наведені також у наскрізному сценарії.

## Доступ і cookie-сесії

POST /api/v1/auth/login приймає email/password, встановлює HttpOnly AccessToken (Path=/api/v1) та RefreshToken (Path=/api/v1/auth), повертає accessToken/tokenType/expiresIn/refreshExpiresIn. Access JWT типово діє 900 секунд; сесія й refresh мають абсолютний строк 30 днів від login. Access також лишається в JSON для Bearer-клієнтів, refresh — тільки в cookie.

POST /api/v1/auth/refresh читає RefreshToken cookie без вимоги чинного access JWT. У транзакції він витрачає старий refresh і створює новий. Повторне використання витраченого токена відкликає сесію; конкурентні refresh одного токена також вважаються replay. Виконуйте один refresh за раз, включно з координацією вкладок. При 401 cookies очищуються; потрібен login.

POST /api/v1/auth/logout відкликає сесії, підтверджені наданими refresh/access cookies або Bearer access (навіть простроченим), і очищує cookies. Ідемпотентна відповідь 200: {"message":"Logged out"}. Інші login-сесії зазвичай не зачіпаються. JWT відкликаної сесії більше не працює через перевірку auth_sessions у guard.

Захищені маршрути приймають Authorization: Bearer або AccessToken cookie. Явний Authorization має пріоритет і не допускає fallback на cookie при помилці. Сервер перевіряє type=access/sub/sid, підпис/exp/issuer/audience, активного користувача, сесію та authVersion. Зміна пароля й деактивація інвалідовують старі сесії; повторна активація їх не відновлює. Старі JWT без sid/type після цього оновлення потребують нового login.

Браузер використовує credentials: include. CORS_ORIGINS — точний список frontend origins, credentials=true; unsafe cookie-auth запити й auth POST потребують дозволеного Origin. Для cookie-клієнта без Origin потрібен X-CSRF-Protection: 1. SameSite типово Lax, Secure типово true у production; для cross-site HTTPS використовуйте None+Secure. Logout/refresh позначені Public metadata, бо не потребують чинного access, але refresh усе одно вимагає валідний refresh cookie, а CSRF-перевірка не вимикається.

Admin має доступ до всього. Manager — до бізнес-ресурсів, але не users. Warehouse — до materials, inventory, production, low-stock і media. Measurer — до measurements, scheduling і media. Installer — до scheduling і media. Auth/me доступний усім п’ятьом ролям. Обмеження на «лише власні записи» не реалізоване.

Публічні website-маршрути: /public/solutions, /public/portfolio, /public/testimonials, /public/faq, /public/media/:id/download, /public/calculations, /public/leads. Swagger і GET / також відкриті. Вичерпний опис сесій, cookie-атрибутів, приклади фронтенду та всі конфігураційні параметри наведено в [README](../README.md).

Login DTO: email нормалізується (trim/lowercase), пароль — непорожній рядок до 128 символів без trim. Мінімум 12 символів перевіряється при створенні/зміні пароля в users API, а не при login.

Origin/CSRF guard пропускає GET/HEAD/OPTIONS і публічні website-маршрути. На решті mutation-маршрутів перевіряються auth POST завжди та захищені запити з непорожнім AccessToken/RefreshToken cookie (також із Bearer). Якщо Origin надано, він має збігатися з origin API або CORS_ORIGINS; custom header не обходить заборонений Origin. Без Origin потрібен `X-CSRF-Protection: 1`, або одночасна відсутність auth cookies і Sec-Fetch-Site. CORS вмикається тільки за непорожнього списку origins.

## Списки

```http
GET /api/v1/orders?page=1&limit=20&sortBy=createdAt&sortOrder=desc&stage=measured
```

```json
{
  "items": [],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 0,
    "totalPages": 0,
    "hasNextPage": false,
    "hasPreviousPage": false
  }
}
```

`page` — ціле 1–10000, `limit` — ціле 1–100. Типово page=1, limit=20, sortBy=createdAt, sortOrder=desc. Для однакових значень використовується id у тому самому напрямку. Порожня/завелика сторінка повертає порожній items, не 404. Для порожнього набору totalPages=0.

`search` — літеральний регістронезалежний пошук до 100 символів; regex-оператори екрануються. Він дозволений лише для ресурсів із текстовими полями пошуку. Фільтри по ID — точне порівняння ObjectId; статуси/типи/булеві поля також точні. Непідтримувані параметри повертають 400. Немає довільних MongoDB-фільтрів від клієнта.

| GET ресурс | Додаткові sortBy (крім createdAt, updatedAt) | Фільтри | search |
|---|---|---|---|
| `/users` | `displayName`, `email`, `role` | `isActive` | displayName, email |
| `/customers` | `name`, `phone` | — | name, phone, email |
| `/leads` | `contactName`, `status` | `status`, `customerId` | contactName, contactPhone |
| `/orders` | `number`, `stage`, `city` | `stage`, `customerId` | number, city, streetAddress |
| `/rooms` | `name`, `sortOrder` | `orderId` | name |
| `/order-stage-history` | `orderId` | `orderId` | — |
| `/order-attachments` | — | `orderId` | — |
| `/measurements` | `version`, `measuredAt`, `areaM2` | — | — |
| `/material-categories` | `name` | — | name |
| `/materials` | `name`, `sku`, `defaultPurchasePrice` | `categoryId`, `isActive` | name, sku, manufacturer |
| `/services` | `name`, `code`, `defaultSalePrice` | `isActive` | name, code |
| `/catalog-items` | `name`, `code`, `salePrice` | `isActive` | name, code |
| `/estimates` | `version`, `totalAmount`, `status` | `orderId`, `status` | — |
| `/employees` | `name`, `position` | `isActive` | name, phone |
| `/teams` | `name` | `isActive` | name |
| `/team-members` | `joinedAt` | `teamId`, `employeeId` | — |
| `/appointments` | `startsAt`, `endsAt`, `status` | `orderId`, `employeeId`, `teamId`, `status`, `type` | — |
| `/work-shifts` | `startedAt`, `endedAt` | `employeeId` | — |
| `/work-logs` | `performedAt`, `amount` | `orderId`, `employeeId` | — |
| `/warehouses` | `name` | `isActive` | name, address |
| `/stock-movements` | `postedAt`, `status` | `warehouseId`, `orderId`, `teamId`, `status`, `type` | — |
| `/stock-balances` | `quantity` | `warehouseId`, `materialId` | — |
| `/warehouse-material-settings` | `minimumQuantity` | `warehouseId`, `materialId` | — |
| `/production-jobs` | `status`, `plannedAreaM2`, `startedAt` | `orderId`, `status`, `materialId` | — |
| `/payments` | `amount`, `paidAt`, `status` | `orderId`, `status`, `type` | — |
| `/solutions` | `title`, `sortOrder`, `startingPrice` | — | title, description |
| `/portfolio` | `title`, `areaM2`, `totalPrice` | — | title, description |
| `/testimonials` | `rating`, `reviewedAt` | — | authorName, text |
| `/faq` | `sortOrder`, `question` | — | question, answer |
| `/media` | `originalName`, `sizeBytes` | `status` | originalName |

Вкладені списки також мають page/limit/sortBy/sortOrder:

- `/orders/:orderId/rooms`, `/orders/:orderId/attachments`, `/orders/:orderId/stage-history`;
- `/rooms/:roomId/measurements`;
- `/orders/:orderId/estimates`, `/estimates/:id/items`;
- `/teams/:teamId/members`;
- `/orders/:orderId/payments`.

Для estimate items sortBy: createdAt/updatedAt (обидва означають порядок sortOrder у вкладеному документі), sortOrder, name, quantity, unitPrice, lineTotal; search по name. Items не мають окремих timestamps.

Public-контент має ті самі поля сортування/пошуку, що відповідний ERP-ресурс; фільтр isPublished не приймається, published=true додає сервер. Reports order-financials/debts: number, acceptedTotal, paidAmount, debtAmount, plannedMarginAmount; search по number/city. Low-stock: quantity, minimumQuantity, materialName; search по назві матеріалу. У звітах також дозволені createdAt/updatedAt. Dashboard і payment-balance — одиночні агреговані об’єкти, без пагінації.

## Запис і команди

Основні ресурси мають GET list, GET `/:id`, POST та PATCH `/:id`. Винятки:

- rooms створюються `POST /orders/:orderId/rooms`;
- measurements створюються `POST /rooms/:roomId/measurements`, незмінні;
- estimates створюються `POST /orders/:orderId/estimates`, PATCH лише draft;
- estimate items: GET/POST `/estimates/:id/items`, PATCH/DELETE `/estimates/:id/items/:itemId`; PATCH замінює весь рядок;
- team membership: POST `/teams/:teamId/members`, POST `/team-members/:id/leave`, історія незмінна;
- order attachments: POST `/orders/:orderId/attachments`, uploadedBy встановлює сервер;
- order-stage-history, stock-balances — тільки читання;
- work-shifts: створення + close, work-logs: тільки створення/читання;
- payments: створення/читання + status тільки для pending;
- media: окремий upload/confirm/download протокол нижче;
- довідники з isActive деактивуються через PATCH; hard delete історичних ресурсів не надається.

| Команда POST | Тіло |
|---|---|
| `/leads/:id/convert` | city, streetAddress, apartment?, customerId? |
| `/leads/:id/status` | status (new/contacted/qualified/lost), lostReason для lost |
| `/orders/:id/transitions` | toStage, reason? |
| `/estimates/:id/accept` | без параметрів |
| `/estimates/:id/status` | status: sent/rejected |
| `/stock-movements/:id/post` | без параметрів |
| `/stock-movements/:id/reverse` | без параметрів |
| `/work-shifts/:id/close` | endedAt |
| `/team-members/:id/leave` | leftAt |
| `/production-jobs/:id/status` | status: cutting/welding/cancelled |
| `/production-jobs/:id/complete` | actualAreaM2 |
| `/payments/:id/status` | status: completed/failed/cancelled |

POST зазвичай повертає 201, login/calculations — 200. PATCH/GET/видалення draft item — 200. Невалідні DTO/бізнес-операції — 400, неавтентифікований запит — 401, недостатня роль — 403, невідомий id — 404, унікальний конфлікт/зміна стану — 409, rate limit — 429, неналаштоване сховище — 503. Помилка має `{ statusCode, message }`, message може бути масивом помилок DTO.

Server-owned поля (stage, version, subtotal, totalAmount, createdBy, uploadedBy, rateSnapshot, amount виробітку тощо) не приймаються як довільні поля create/update DTO. POST convert/post/reverse/accept повторно не створює дубліката вже завершеної тієї самої операції; для звичайного створення payment та інших ресурсів загального Idempotency-Key немає.

## Калькулятор і заміри

```json
{
  "items": [
    { "catalogItemId": "<ObjectId>", "areaM2": "20.0000" }
  ]
}
```

Калькулятор вибирає areaM2/perimeterM/quantity за calculationBasis позиції каталогу. Результат попередній. Public lead приймає contactName, contactPhone, roomDescription? та calculation? з таким самим тілом; сервер повторно рахує snapshot і повертає лише id/status заявки.

Measurement create: measuredAt, measuredBy?, shapeType, geometry.vertices (x/y у міліметрах), fixtures?, shrinkagePercent?. areaM2/perimeterM/cornerCount/cuttingAreaM2/version обчислюються сервером. Усадка реалізована як лінійна по кожному виміру: площа × (1 − відсоток/100)²; це MVP-припущення потребує підтвердження виробництвом.

## Гроші, платежі та звіти

Гроші передаються рядками з максимум двома десятковими знаками, кількості — рядками з максимум чотирма. Сервер округлює підсумки до двох знаків ROUND_HALF_UP. Валюта MVP — UAH. Date-поля — ISO 8601 UTC; validUntil є моментом завершення дії, а не включним локальним днем.

`GET /orders/:orderId/payment-balance`: acceptedTotal, paidAmount (успішні payment мінус refund), debtAmount, overpaidAmount, hasAcceptedEstimate. `/reports/dashboard` агрегує stages, newLeads, upcomingAppointments, totals. plannedMarginAmount — погоджена сума мінус планова собівартість snapshot, не фактична бухгалтерська маржа. `/reports/low-stock` включає налаштовані warehouse/material із відсутнім балансом як нуль; поріг спрацьовує при quantity < minimumQuantity.

## Файли

1. `POST /media`: mimeType, sizeBytes, originalName → file + uploadUrl, method PUT, необхідні headers; key генерує сервер.
2. Завантажити байти безпосередньо на uploadUrl протягом 300 секунд.
3. `POST /media/:id/confirm`: сервер перевіряє object metadata, статус стає ready.
4. `GET /media/:id/download`: signed URL для ERP.
5. Public URL видається лише для media опублікованого portfolio через `/public/media/:id/download`.

S3_BUCKET має вказувати на існуючий bucket; доступ та мережеві CORS потрібно налаштувати в AWS. Сервер не створює bucket і не перевіряє вміст на шкідливий код. Підтримуються JPEG/PNG/WebP/PDF до 20 MiB.


## Приклади помилок та поведінка клієнта

Невідоме поле сортування:

```http
GET /api/v1/customers?sortBy=passwordHash
Authorization: Bearer <token>
```

```json
{"statusCode":400,"message":"sortBy must be one of: createdAt, updatedAt, name, phone"}
```

Для DTO-валідації message — масив, наприклад:

```json
{"statusCode":400,"message":["limit must not be greater than 100"]}
```

Конфлікт унікального коду/артикула/email:

```json
{"statusCode":409,"message":"A resource with these unique fields already exists"}
```

Повідомлення призначені для пояснення; не використовуйте англійський текст як стабільний машинний error code. Стабільного окремого коду доменної помилки поки немає. Редагування accepted estimate повертає 400, а update posted stock movement — 409: орієнтуйтеся на контракт конкретної операції, а не на правило «будь-яка заборонена зміна = 409».

Для numeric/decimal payload не робіть автоматичного перетворення JSON number ↔ string. `"amount":"100.00"` валідний, `"amount":100` — ні. Відповідь Decimal128 може мати іншу кількість завершальних нулів (`"7"`, `"7.0000"`): порівнюйте як decimal-значення й форматуйте для UI окремо.

Query-фільтри по датах, довільна багатопольова сортировка, cursor pagination, пошук за довільним полем і фільтр isPublished на ERP-контенті зараз не надаються. Дозволені query-параметри перелічені для кожного ресурсу. POST/PUT семантика не взаємозамінна: PUT routes у цьому API відсутні.
