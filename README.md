# StelyaPro API

NestJS 11 REST API на TypeScript/Express для клієнтського сайту та ERP. MongoDB/Mongoose, Swagger, JWT, AWS Lambda й опційне файлове сховище S3.

## Документація

- [Наскрізний сценарій](docs/workflow.md) — запити й відповіді від заявки до завершеного замовлення, правила станів та фінансові приклади.
- [Правила REST API](docs/api.md) — пагінація, сортування, фільтри, команди та формати даних.
- [Повний довідник](docs/reference.md) — кожна операція, доступ, параметри, DTO, успішні відповіді та помилки.
- [Запуск та експлуатація](docs/operations.md) — усі environment variables, MongoDB, AWS/Lambda/S3, CORS, діагностика.
- [Архітектура](docs/architecture.md) та [карта модулів](docs/module-map.md).
- [Результати перевірок](docs/verification.md) та [OpenAPI JSON](docs/openapi.json).

Live Swagger: `/docs`; JSON: `/docs-json`. Документація доступна без JWT, у тому числі в production.

## Запуск

Потрібні Node.js 22+, npm і доступ до віддаленої MongoDB з підтримкою транзакцій (наприклад MongoDB Atlas).

```sh
npm ci
# Якщо .env ще немає — скопіюйте .env.example у .env.
# Заповніть MONGODB_URI віддаленої бази та JWT_SECRET.
# Для першого адміністратора задайте BOOTSTRAP_ADMIN_EMAIL і BOOTSTRAP_ADMIN_PASSWORD.
# JWT_SECRET: щонайменше 32 випадкові символи; пароль адміністратора: від 12 символів.
npm start
```

`npm start` сам збирає TypeScript і запускає сервер. Застосунок читає MONGODB_URI з `.env` та підключається безпосередньо до вказаної віддаленої бази. Docker і локальну MongoDB запускати не потрібно. `npm run start:dev` використовує ту саму базу з автоматичним перезапуском після змін коду.

Приклад URI: `mongodb+srv://<db-user>:<db-password>@<cluster-host>/stelyapro?retryWrites=true&w=majority`. Підставте власні значення; наявний `.env` перезаписувати не потрібно.

На першому запуску bootstrap створює адміністратора, якщо немає акаунта з указаним email. Існуючі акаунти та паролі не перезаписуються. Після створення приберіть bootstrap-пароль з оточення.

На відміну від початкового каркаса, реалізований бізнес-API потребує **MONGODB_URI та JWT_SECRET**. Без доступної бази застосунок не запускається.

- `GET /` — liveness.
- `/docs` — Swagger UI з Bearer authorization.
- `/docs-json` — актуальна OpenAPI-специфікація.
- `/api/v1/auth/login` — створення cookie-сесії та отримання access JWT.
- `/api/v1/auth/refresh` — ротація RefreshToken cookie.
- `/api/v1/auth/logout` — відкликання сесії та очищення cookies.
- `/api/v1/auth/me` — поточний користувач.

Основні контракти та приклади: [docs/api.md](docs/api.md). Повний знімок API: [docs/openapi.json](docs/openapi.json).

## Функціональні можливості сервера

Сервер обслуговує два фронтенди: публічний сайт для замовників і внутрішню ERP/адмін-панель для працівників. Обидва використовують один JSON REST API та спільну MongoDB. Самі сторінки сайту й панелі розробляються окремо; backend зберігає дані, перевіряє доступ, виконує розрахунки та бізнес-команди.

Основний робочий цикл: **заявка → клієнт і замовлення → кімнати та заміри → кошторис → погодження → виробництво → складська видача → монтаж → оплата й завершення**. Частина кроків незалежна: наприклад, оплата, статус виїзду та етап замовлення не змінюють один одного автоматично.

| Напрям | Що реалізовано |
|---|---|
| ERP-акаунти й доступ | Перший admin через bootstrap, login за email/password, cookie AccessToken/RefreshToken, ротація, logout, ролі, деактивація, створення й редагування акаунтів адміністратором |
| Клієнти | Контактні дані фізичних осіб/компаній, телефон, email, нотатки; пошук, пагінація та сортування. Однаковий телефон дозволений різним клієнтам |
| Заявки | Публічне приймання форми сайту, ручні заявки, джерело, призначений менеджер, статус і причина втрати; серверний snapshot калькулятора; транзакційна конвертація в замовлення |
| Замовлення | Згенерований номер, клієнт, адреса, менеджер, примітки, керовані переходи етапів та історія з автором зміни. Оплата обліковується окремо |
| Кімнати й заміри | Кілька кімнат на замовлення, незмінні версії замірів, rectangle/L-shape/polygon, координати в міліметрах, серверний розрахунок площі, периметра й площі розкрою |
| Каталог | Категорії та матеріали, закупівельні ціни, роботи й ставки, продажні позиції з композицією матеріалів/робіт, одиницями, ціною та базою розрахунку; деактивація isActive |
| Попередній калькулятор | Розрахунок за площею, периметром або кількістю на основі активного каталогу; сервер сам бере ціну. Результат попередній і не є погодженим кошторисом |
| Кошториси | Версії на замовлення, рядки для кімнат, каталожні або ручні позиції, snapshot назви/ціни/собівартості, знижка й підсумки, sent/rejected/accept; незмінність погодженої версії та supersede попередньої |
| Працівники й бригади | Employee окремо від ERP-акаунта, склад бригад та історія вступу/виходу. Зміна членства не переписує історичні записи |
| Календар виїздів | Заміри, монтажі й сервісні виїзди, інтервал часу, бригада/працівник, статус і нотатки; фільтри та сортування. Перевірки перетинів бронювання немає |
| Робочі зміни та виробіток | Відкриття/закриття зміни, одна незакрита зміна на працівника, виконані роботи з кількістю й snapshot ставки; сервер рахує суму виробітку |
| Склад | Склади, чернетки receipt/issue/return/adjustment з рядками, транзакційне проведення, залишки, запобігання від’ємному балансу, компенсуюче сторнування та мінімальні залишки |
| Виробництво | Завдання для конкретної версії заміру, матеріал, виконавець, планова/фактична площа, queued/cutting/welding/ready/cancelled. Завершення job не списує склад автоматично |
| Платежі | Ручний облік payment/refund, метод і статус, дата, примітки; чиста сума оплат, борг і переплата від погодженого кошторису; перевірка суми повернень |
| Контент сайту | Рішення/типи стель, портфоліо, відгуки та FAQ; чернетки й isPublished, порядок відображення, media портфоліо та cover. Публічні списки містять лише published-записи |
| Файли | Метадані та presigned S3 upload/download, confirm розміру/MIME, статус pending/ready; JPEG/PNG/WebP/PDF до 20 MiB; вкладення замовлення й медіа портфоліо |
| Звіти | Dashboard за етапами, нові заявки й майбутні виїзди; фінанси замовлень, борги, планова маржа та матеріали нижче мінімального залишку |
| Спільні API-механізми | DTO-валідація, заборона сторонніх полів, десяткові рядки для грошей/кількостей, пагінація та дозволене сортування, єдиний формат помилок, Swagger, CORS, IP-ліміти public/login |

Гроші обчислюються Decimal.js та зберігаються Decimal128; валюта MVP — UAH. Складські рухи та критичні команди використовують MongoDB-транзакції, тому віддалена база повинна підтримувати replica set або sharded cluster. Детальний приклад усього циклу — [workflow.md](docs/workflow.md).

Важливі межі поточної реалізації:

- Оплата — облік введених платежів, а не проведення банківської/карткової транзакції. Інтеграції з платіжним провайдером та реальною оплатою частинами немає.
- Планова маржа рахується зі snapshot кошторису; це не повна бухгалтерська маржа за фактичними витратами.
- Виробіток реалізований, але повного payroll із періодами, нарахуваннями й виплатами зарплат немає.
- Склад веде кількості матеріалів, але не окремі рулони, обрізки або автоматичну оптимізацію розкрою.
- Формула усадки лінійна: area × (1 − percent/100)²; це MVP-припущення потрібно підтвердити виробництвом.
- Завершення order не вимагає автоматично нульового боргу, ready всіх jobs або completed всіх appointments. Кожний стан змінюється відповідною командою.
- Доступ визначається роллю на рівні ресурсу; автоматичного обмеження «лише мої об’єкти» та multitenancy немає.
- Завантаження файлів потребує налаштованого S3. Сам API не створює bucket, не сканує вміст і не прибирає орфанні файли автоматично.

## Які ендпоінти використовує публічний сайт

Базовий префікс — `/api/v1/public`. Ці маршрути **не потребують JWT** і призначені для відвідувача клієнтського сайту:

| Метод | Ендпоінт | Призначення та результат |
|---|---|---|
| GET | `/api/v1/public/solutions` | Список опублікованих рішень/типів стель з описами, особливостями й початковою ціною |
| GET | `/api/v1/public/portfolio` | Список опублікованих проєктів портфоліо з характеристиками та посиланнями на mediaFileId |
| GET | `/api/v1/public/testimonials` | Список опублікованих відгуків |
| GET | `/api/v1/public/faq` | Список опублікованих запитань/відповідей |
| POST | `/api/v1/public/calculations` | Попередній розрахунок за catalogItemId і площею/периметром/кількістю; повертає рядки й totalAmount, preliminary=true |
| POST | `/api/v1/public/leads` | Надсилання форми заявки: contactName, contactPhone, roomDescription? і calculation?; повертає лише id та status створеної заявки |
| GET | `/api/v1/public/media/{id}/download` | Тимчасова signed URL для ready-файла, який використано в опублікованому портфоліо; expiresIn=300 секунд |

Списки контенту підтримують page/limit/sortBy/sortOrder і пошук по дозволених полях. Фільтр published=true додає сервер — передати isPublished=false через public API не можна. Окремих public detail endpoints `/solutions/:slug` або `/portfolio/:id` зараз немає; контракт містить саме перелічені списки.

Калькулятор і public lead не приймають погоджену ціну/підсумок із браузера. При надсиланні calculation у lead сервер повторно рахує snapshot за актуальним каталогом. Manual та неактивні каталожні позиції публічним калькулятором не обробляються. Публічної видачі всього внутрішнього каталогу materials/catalog-items немає: site UI передає відомі йому catalogItemId для розрахунку.

Public media не відкриває файли вкладень ERP-замовлень автоматично. Сама signed URL має строк дії; фронтенд зберігає mediaFileId і отримує URL за потреби. Ліміт усіх `/public/*` разом — 60 запитів за хвилину на IP.

Публічний сайт не повинен викликати `/api/v1/customers`, `/orders`, `/estimates`, `/payments` або інші ERP-ресурси для створення заявки. Для нього призначений POST `/api/v1/public/leads`. Особистого кабінету замовника з переглядом його замовлень у поточному API немає.

### Анонімні маршрути, які не є функціями клієнтського сайту

| Метод | Ендпоінт | Для кого |
|---|---|---|
| POST | `/api/v1/auth/login` | Форма входу працівника до ERP; анонімний запит повертає JWT після перевірки email/password |
| GET | `/` | Технічна liveness-перевірка API |
| GET | `/docs` | Swagger UI для розробників та тестування |
| GET | `/docs-json` | OpenAPI JSON для інструментів інтеграції |

POST `/api/v1/auth/refresh` та POST `/api/v1/auth/logout` — також маршрути сесії ERP: refresh потребує RefreshToken cookie, але не чинного access JWT; logout ідемпотентно відкликає надану сесію й очищує cookies. Вони не є функціями клієнтського сайту.

Тобто «без JWT» не завжди означає «для клієнтського сайту»: login належить ERP, а Swagger та status — технічній інтеграції. Документація відкрита також у поточному AWS deployment.

## Які ендпоінти використовує адмін-панель / ERP

Окремого префікса `/admin` немає. ERP працює із захищеними `/api/v1/...` ресурсами через HttpOnly AccessToken cookie або `Authorization: Bearer <accessToken>`. Під «адмін-панеллю» тут мається на увазі інтерфейс працівників: користувачам manager/warehouse/measurer/installer доступні їхні розділи, а не тільки роль admin.

| Розділ панелі | Основні ресурси/команди | Що робить UI |
|---|---|---|
| Поточна сесія та акаунти | auth/login, auth/me, auth/refresh, auth/logout, users | Отримує актуальну роль; admin створює користувачів, змінює пароль/роль/isActive |
| CRM | customers, leads, leads/:id/status, leads/:id/convert | Шукає клієнтів, опрацьовує заявки та конвертує їх у замовлення |
| Замовлення | orders, orders/:id/transitions, вкладені rooms/attachments/stage-history | Веде об’єкт, кімнати, документи й воронку; показує історію етапів |
| Заміри | measurements, rooms/:roomId/measurements | Додає нову версію креслення й читає попередні |
| Каталог і калькулятор | material-categories, materials, services, catalog-items, calculations | Веде ціни/склад позицій та виконує попередній розрахунок у ERP |
| Кошториси | orders/:orderId/estimates, estimates, estimates/:id/items, accept/status | Створює версії та рядки, редагує draft, погоджує або відхиляє кошторис |
| Команда та календар | employees, teams, team-members, appointments | Веде працівників, членство бригад і план виїздів |
| Робочий час і виробіток | work-shifts, work-shifts/:id/close, work-logs | Відкриває/закриває зміни й фіксує виконані роботи |
| Склад | warehouses, stock-movements, post/reverse, stock-balances, warehouse-material-settings | Веде чернетки документів, проводить/сторнує рухи, показує залишки й пороги |
| Виробництво | production-jobs, status/complete | Планує завдання за конкретним заміром та фіксує виконання |
| Фінанси | payments, payments/:id/status, orders/:orderId/payments та payment-balance | Реєструє оплату/повернення й показує борг/переплату |
| Контент сайту | solutions, portfolio, testimonials, faq | Створює й редагує записи та керує isPublished; public версії тільки читаються відвідувачами |
| Файли | media, media/:id/confirm, media/:id/download | Отримує upload URL, завантажує байти в S3, підтверджує metadata й отримує download URL |
| Аналітика | reports/dashboard, reports/order-financials, reports/debts, reports/low-stock | Показує агреговані показники, планову маржу, борги та критичні залишки |

Приклад розмежування контенту: `GET /api/v1/public/portfolio` читає лише опубліковане портфоліо без JWT; `GET /api/v1/portfolio` дає ERP-список із чернетками, а POST/PATCH `/api/v1/portfolio...` використовуються для редагування. Так само розділені solutions, testimonials і faq.

Звичайні ресурси переважно мають GET списку, GET за id, POST і PATCH. Це не правило для всіх: measurements/work-logs незмінні, stock-balances та stage-history лише читаються, а стани й транзакційні операції мають окремі POST-команди. DELETE надається лише для рядка draft-кошторису. Не будуйте CRUD UI з автоматичним припущенням наявності всіх HTTP-методів.

### Повний перелік захищених маршрутів панелі

У таблиці наведені всі поточні захищені шляхи та їхні точні методи з OpenAPI. `{id}`, `{orderId}` тощо — параметри, які потрібно замінити реальним ObjectId; фігурні дужки не надсилаються в URL. Дозволи конкретних ролей описані нижче в розділі авторизації та для кожної операції в [повному довіднику](docs/reference.md).

<!-- BEGIN ERP ENDPOINT INVENTORY -->

| Методи | Захищений ендпоінт |
|---|---|
| GET | `/api/v1/auth/me` |
| GET, POST | `/api/v1/users` |
| GET, PATCH | `/api/v1/users/{id}` |
| GET, POST | `/api/v1/customers` |
| GET, PATCH | `/api/v1/customers/{id}` |
| POST | `/api/v1/leads/{id}/convert` |
| POST | `/api/v1/leads/{id}/status` |
| GET, POST | `/api/v1/leads` |
| GET, PATCH | `/api/v1/leads/{id}` |
| GET, POST | `/api/v1/orders/{orderId}/rooms` |
| GET, POST | `/api/v1/orders/{orderId}/attachments` |
| GET | `/api/v1/orders/{orderId}/stage-history` |
| POST | `/api/v1/orders/{id}/transitions` |
| GET, POST | `/api/v1/orders` |
| GET, PATCH | `/api/v1/orders/{id}` |
| GET | `/api/v1/rooms` |
| GET, PATCH | `/api/v1/rooms/{id}` |
| GET | `/api/v1/order-stage-history` |
| GET | `/api/v1/order-stage-history/{id}` |
| GET | `/api/v1/order-attachments` |
| GET, PATCH | `/api/v1/order-attachments/{id}` |
| POST | `/api/v1/calculations` |
| GET, POST | `/api/v1/material-categories` |
| GET, PATCH | `/api/v1/material-categories/{id}` |
| GET, POST | `/api/v1/materials` |
| GET, PATCH | `/api/v1/materials/{id}` |
| GET, POST | `/api/v1/services` |
| GET, PATCH | `/api/v1/services/{id}` |
| GET, POST | `/api/v1/catalog-items` |
| GET, PATCH | `/api/v1/catalog-items/{id}` |
| GET | `/api/v1/measurements` |
| GET | `/api/v1/measurements/{id}` |
| GET, POST | `/api/v1/rooms/{roomId}/measurements` |
| GET | `/api/v1/estimates` |
| GET, PATCH | `/api/v1/estimates/{id}` |
| GET, POST | `/api/v1/orders/{orderId}/estimates` |
| POST | `/api/v1/estimates/{id}/accept` |
| POST | `/api/v1/estimates/{id}/status` |
| GET, POST | `/api/v1/estimates/{id}/items` |
| PATCH, DELETE | `/api/v1/estimates/{id}/items/{itemId}` |
| GET, POST | `/api/v1/teams/{teamId}/members` |
| GET, POST | `/api/v1/employees` |
| GET, PATCH | `/api/v1/employees/{id}` |
| GET, POST | `/api/v1/teams` |
| GET, PATCH | `/api/v1/teams/{id}` |
| GET | `/api/v1/team-members` |
| GET | `/api/v1/team-members/{id}` |
| POST | `/api/v1/team-members/{id}/leave` |
| GET, POST | `/api/v1/appointments` |
| GET, PATCH | `/api/v1/appointments/{id}` |
| POST | `/api/v1/work-shifts/{id}/close` |
| GET, POST | `/api/v1/work-shifts` |
| GET | `/api/v1/work-shifts/{id}` |
| GET, POST | `/api/v1/work-logs` |
| GET | `/api/v1/work-logs/{id}` |
| GET, POST | `/api/v1/warehouses` |
| GET, PATCH | `/api/v1/warehouses/{id}` |
| POST | `/api/v1/stock-movements/{id}/post` |
| POST | `/api/v1/stock-movements/{id}/reverse` |
| GET, POST | `/api/v1/stock-movements` |
| GET, PATCH | `/api/v1/stock-movements/{id}` |
| GET | `/api/v1/stock-balances` |
| GET | `/api/v1/stock-balances/{id}` |
| GET, POST | `/api/v1/warehouse-material-settings` |
| GET, PATCH | `/api/v1/warehouse-material-settings/{id}` |
| POST | `/api/v1/production-jobs/{id}/complete` |
| POST | `/api/v1/production-jobs/{id}/status` |
| GET, POST | `/api/v1/production-jobs` |
| GET, PATCH | `/api/v1/production-jobs/{id}` |
| GET | `/api/v1/orders/{orderId}/payments` |
| GET | `/api/v1/orders/{orderId}/payment-balance` |
| POST | `/api/v1/payments/{id}/status` |
| GET, POST | `/api/v1/payments` |
| GET | `/api/v1/payments/{id}` |
| GET, POST | `/api/v1/solutions` |
| GET, PATCH | `/api/v1/solutions/{id}` |
| GET, POST | `/api/v1/portfolio` |
| GET, PATCH | `/api/v1/portfolio/{id}` |
| GET, POST | `/api/v1/testimonials` |
| GET, PATCH | `/api/v1/testimonials/{id}` |
| GET, POST | `/api/v1/faq` |
| GET, PATCH | `/api/v1/faq/{id}` |
| POST | `/api/v1/media/{id}/confirm` |
| GET | `/api/v1/media/{id}/download` |
| GET, POST | `/api/v1/media` |
| GET | `/api/v1/media/{id}` |
| GET | `/api/v1/reports/dashboard` |
| GET | `/api/v1/reports/order-financials` |
| GET | `/api/v1/reports/debts` |
| GET | `/api/v1/reports/low-stock` |

<!-- END ERP ENDPOINT INVENTORY -->

### Що врахувати під час інтеграції двох фронтендів

- Сайт надсилає анонімні `/public/*` запити; ERP після login використовує JWT для своїх ресурсів. Спільний origin або знання URL не надають додаткових дозволів.
- Заявка із сайту одразу потрапляє до тієї самої leads-колекції, яку читає менеджер у ERP; окремого перенесення між двома базами немає.
- У UI зміна status/stage, погодження кошторису, проведення складу й завершення job викликають відповідну команду. Не підміняйте команду довільним PATCH службових полів.
- Списки читаються посторінково; поля сортування та фільтри беріть із контракту ресурсу. Не всі розділи мають однакові query-параметри.
- Для upload використовуйте видану S3 URL без Bearer JWT сервера: вона підписана окремо. Для ERP-кроків отримання metadata/URL та confirm потрібен AccessToken cookie або Bearer access JWT.
- CORS_ORIGINS має включати origin обох фронтендів. Це налаштування браузерного доступу; реальні права даних перевіряють guards.

### MVP адмін-панелі: що реалізувати в першу чергу

Мінімальний набір, без якого панель не працює: увійти → знайти/створити клієнта → створити замовлення → внести кімнату й замір → скласти кошторис → прийняти оплату, а також призначити бригаду на виїзд у календарі. Воронка заявок, переходи етапів, склад, виробництво, контент сайту, файли й звіти — наступні ітерації.

| # | Розділ | Ендпоінти | Навіщо в MVP |
|---|---|---|---|
| 1 | Вхід | `POST /api/v1/auth/login`, `GET /api/v1/auth/me`, `POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout` | Без входу панель недоступна; `me` дає роль поточного користувача |
| 2 | Клієнти | `GET /api/v1/customers`, `GET /api/v1/customers/:id`, `POST /api/v1/customers`, `PATCH /api/v1/customers/:id` | Список із пошуком, картка, створення й редагування контакту |
| 3 | Замовлення | `GET /api/v1/orders`, `GET /api/v1/orders/:id`, `POST /api/v1/orders`, `PATCH /api/v1/orders/:id` | Центральна сутність: клієнт, адреса, менеджер, примітки |
| 4 | Кімнати | `GET /api/v1/orders/:orderId/rooms`, `POST /api/v1/orders/:orderId/rooms`, `PATCH /api/v1/rooms/:id` | Об’єкти розрахунку всередині замовлення |
| 5 | Заміри | `GET /api/v1/rooms/:roomId/measurements`, `POST /api/v1/rooms/:roomId/measurements` | Площа й периметр, від яких рахується ціна |
| 6 | Каталог (мінімум) | `GET /api/v1/catalog-items`, `POST /api/v1/catalog-items`, `PATCH /api/v1/catalog-items/:id` | Продажні позиції з ціною для кошторису; матеріали й роботи можна додати пізніше |
| 7 | Кошторис | `GET /api/v1/orders/:orderId/estimates`, `POST /api/v1/orders/:orderId/estimates`, `GET /api/v1/estimates/:id`, `POST /api/v1/estimates/:id/items`, `PATCH /api/v1/estimates/:id/items/:itemId`, `DELETE /api/v1/estimates/:id/items/:itemId`, `POST /api/v1/estimates/:id/accept` | Сума для клієнта та погоджена версія, від якої рахується борг |
| 8 | Оплати | `GET /api/v1/orders/:orderId/payments`, `POST /api/v1/payments`, `GET /api/v1/orders/:orderId/payment-balance` | Фіксація передоплати/оплати й залишок боргу |
| 9 | Працівники й бригади | `GET /api/v1/employees`, `POST /api/v1/employees`, `PATCH /api/v1/employees/:id`, `GET /api/v1/teams`, `POST /api/v1/teams`, `PATCH /api/v1/teams/:id`, `GET /api/v1/teams/:teamId/members`, `POST /api/v1/teams/:teamId/members`, `POST /api/v1/team-members/:id/leave` | Хто їде на замір і монтаж: працівники, склад бригад, вихід зі складу бригади |
| 10 | Календар виїздів | `GET /api/v1/appointments`, `GET /api/v1/appointments/:id`, `POST /api/v1/appointments`, `PATCH /api/v1/appointments/:id` | Заміри й монтажі на дату й час із бригадою/працівником; фільтр за періодом для календаря |

Створення ERP-акаунтів (`POST /api/v1/users`, `PATCH /api/v1/users/{id}`) у MVP можна замінити bootstrap-адміністратором і додати, коли в панелі з’явиться більше одного користувача.

## Авторизація: cookies, AccessToken, RefreshToken та сесії

ERP підтримує дві форми передавання **того самого access JWT**: cookie `AccessToken` або заголовок `Authorization: Bearer <token>`. Login встановлює два HttpOnly cookies; refresh продовжує роботу користувача без повторного введення пароля; logout відкликає сесію в MongoDB й очищає cookies.

### 1. Облікові дані та початковий адміністратор

MONGODB_URI містить credentials сервера до MongoDB. Email/password у login належать ERP-акаунту, а JWT_SECRET використовується тільки сервером для підпису access JWT. Це різні облікові дані; JWT_SECRET і MongoDB password фронтенду не передаються.

Публічного signup немає. Перший admin створюється під час старту застосунку за явно заданою парою:

```dotenv
BOOTSTRAP_ADMIN_EMAIL=admin@example.com
BOOTSTRAP_ADMIN_PASSWORD=<власний пароль від 12 до 128 символів>
```

Сервер створює `Administrator`, role=admin, isActive=true у базі MONGODB_URI, якщо email ще не існує. Email нормалізується в lowercase. Існуючий акаунт не отримує новий пароль/роль/active-стан через bootstrap. Login приймає непорожній рядок пароля до 128 символів; мінімум 12 застосовується при створенні/зміні пароля через users API; bootstrap сам перевіряє тільки мінімум 12, тому не використовуйте для нього пароль понад 128.

Після створення приберіть **обидві** bootstrap-змінні або залиште обидві порожніми. Заданий лише один параметр, невалідний email або короткий пароль зупиняють старт. У Lambda bootstrap відбувається під час ініціалізації застосунку. Якщо локальний API й Lambda використовують ту саму MongoDB, акаунти в них спільні.

### 2. Які токени створюються

| Значення | Формат і призначення | Типовий строк |
|---|---|---|
| AccessToken | JWT HS256 для доступу до ERP. Claims: sub=userId, sid=sessionId, type=access, випадковий jti, iat/exp, iss=stelyapro-api, aud=stelyapro-erp | 900 секунд, тобто 15 хвилин |
| RefreshToken | Непрозорий випадковий токен для оновлення сесії; не JWT. Сервер зберігає тільки SHA-256 hash, а не сам токен | До завершення фіксованої сесії, типово 30 днів від login |
| Сесія | Запис auth_sessions: userId, expiresAt, revokedAt і версія авторизації користувача | Фіксований expiresAt від login |

Access JWT підписаний, а не зашифрований; пароль/hash/email/role в payload не записуються. Роль і active-стан перечитуються з MongoDB. Навіть правильно підписаний JWT не відкриває доступ, якщо його сесія прострочена, відкликана або має неактуальну authVersion.

Refresh не пересуває expiresAt сесії на наступні 30 днів: її строк абсолютний. З кожним refresh зменшується залишок часу refresh cookie. Access JWT теж не видається на строк довший за залишок сесії. Після завершення сесії потрібен новий login.

### 3. Cookies та налаштування середовища

Назви case-sensitive: **AccessToken** та **RefreshToken**.

| Атрибут | AccessToken | RefreshToken |
|---|---|---|
| HttpOnly | true | true |
| Path | /api/v1 | /api/v1/auth |
| Max-Age | expiresIn із відповіді | refreshExpiresIn із відповіді |
| Secure | Типово false локально, true у production | Так само |
| SameSite | Типово Lax, налаштовується | Так само |
| Domain | Типово не заданий: host-only | Так само |

Refresh cookie має вузький Path: браузер надсилає його до auth-маршрутів, а не до всіх бізнес-ресурсів. JavaScript не читає HttpOnly cookies через document.cookie; браузер зберігає й надсилає їх сам. Для сумісності з наявними Bearer-клієнтами accessToken також залишається в JSON відповіді login/refresh. RefreshToken **ніколи** не повертається в JSON. Отже, HttpOnly захищає cookie-сховище, але не робить JSON accessToken недоступним JavaScript; cookie-фронтенд може просто ігнорувати це поле.

```dotenv
AUTH_ACCESS_TTL_SECONDS=900
AUTH_REFRESH_TTL_SECONDS=2592000
AUTH_COOKIE_SECURE=
AUTH_COOKIE_SAME_SITE=lax
AUTH_COOKIE_DOMAIN=
CORS_ORIGINS=http://localhost:3001,http://localhost:3002
```

- AUTH_ACCESS_TTL_SECONDS: ціле 60–3600.
- AUTH_REFRESH_TTL_SECONDS: ціле 3600–7776000, тобто максимум 90 днів.
- Порожній AUTH_COOKIE_SECURE означає автоматичний вибір за NODE_ENV; явно дозволені true/false. У production Secure=false заборонений.
- AUTH_COOKIE_SAME_SITE: lax, strict або none. Для none обов’язковий Secure=true.
- AUTH_COOKIE_DOMAIN зазвичай залишайте порожнім: cookie належить hostname API. Якщо задаєте Domain, це hostname без scheme, port або path.
- CORS_ORIGINS: точні HTTP(S) origins без шляхів, завершального `/` та wildcard; сервер вмикає credentials=true для цього списку.

Для HTTPS API й фронтенду на **різних сайтах** потрібні SameSite=None і Secure=true. Наприклад, localhost-фронтенд і execute-api.amazonaws.com є cross-site. Різні порти одного localhost з однаковою scheme — cross-origin, але same-site; для них зазвичай достатньо Lax і правильного CORS. SameSite=None не скасовує політики браузера щодо third-party cookies: за блокування таких cookies потрібна same-site схема доменів або frontend proxy. Cookie Domain не може довільно поширити cookie між непов’язаними доменами.

### 4. Login: POST /api/v1/auth/login

```http
POST /api/v1/auth/login
Content-Type: application/json

{"email":"admin@example.com","password":"<ваш пароль>"}
```

Послідовність: IP-ліміт → перевірка Origin для браузерного запиту → DTO → пошук активного користувача → scrypt-перевірка пароля → створення сесії та hash refresh-токена в транзакції → видача cookies й access JWT.

Email обрізається по краях і переводиться в lowercase; пароль не обрізається й не змінює регістр. Невідомий email, неправильний пароль або неактивний акаунт дають однаковий 401 Invalid credentials. Невалідний DTO дає 400. Кожний успішний login створює окрему сесію, тому пристрої можуть працювати незалежно.

Успішна відповідь — 200 і **два окремі Set-Cookie**, а JSON містить:

```json
{
  "accessToken":"<access JWT для сумісності з Bearer-клієнтами>",
  "tokenType":"Bearer",
  "expiresIn":900,
  "refreshExpiresIn":2592000
}
```

refreshExpiresIn відображає залишок часу й може бути на секунду меншим від конфігураційного TTL через час обробки. Відповіді auth мають Cache-Control: no-store. Login не повертає user-об’єкт: актуальні id/email/role отримуйте через `/auth/me`.

### 5. Доступ за cookie або Authorization

Браузерний фронтенд:

```typescript
const response = await fetch(`${API_BASE_URL}/api/v1/auth/me`, {
  credentials: 'include',
});
```

Bearеr-клієнт:

```http
GET /api/v1/auth/me
Authorization: Bearer <accessToken>
```

Якщо Authorization **присутній**, він має пріоритет над cookie. Невалідний, прострочений або неправильно оформлений заголовок поверне 401, навіть за наявності валідного AccessToken cookie. Сервер не переключає такий запит на інший акаунт із cookies. Якщо заголовок відсутній, перевіряється cookie AccessToken. У cookie/header потрібен саме access JWT; refresh-токен не відкриває бізнес-маршрути.

Сервер перевіряє JWT-підпис/issuer/audience/exp/type/sub/sid, завантажує користувача й сесію з MongoDB, перевіряє їхній зв’язок, isActive, expiresAt, revokedAt та authVersion. Потім RolesGuard перевіряє актуальну роль. Старі JWT, видані до впровадження сесій і без sid/type, більше не приймаються — після цього оновлення потрібно один раз увійти заново.

Успішний `/auth/me`:

```json
{"id":"507f1f77bcf86cd799439011","role":"admin","email":"admin@example.com"}
```

Він доступний усім активним ERP-ролям, displayName не повертає. 401 означає відсутній/невалідний доступ або сесію; 403 — відсутню роль чи відхилений Origin для cookie mutation. Відсутність доступу до MongoDB не слід автоматично трактувати як неправильний пароль.

### 6. Refresh: POST /api/v1/auth/refresh

```typescript
const response = await fetch(`${API_BASE_URL}/api/v1/auth/refresh`, {
  method: 'POST',
  credentials: 'include',
});
```

Чинний AccessToken не потрібен: він може бути прострочений або вже видалений браузером. Сервер читає **лише RefreshToken cookie**, а не refresh із body/query/Authorization. Він перевіряє hash, користувача, строк і стан сесії, позначає старий refresh використаним та створює новий у тій самій транзакції. Відповідь 200 має той самий JSON-формат, що login, і встановлює нові AccessToken/RefreshToken cookies. Access JWT має новий jti навіть при двох операціях в одну секунду.

Кожен refresh-токен одноразовий. Використані hash-записи зберігаються до завершення сесії для виявлення replay; TTL-індекси прибирають їх пізніше. Сервер не покладається на миттєве TTL-видалення — expiresAt перевіряється явно.

**Повторне використання вже витраченого refresh відкликає всю цю сесію**, включно з новою парою, виданою попереднім refresh. Відкликання комітиться до повернення 401. Невідомий випадковий secret із чужим sessionId не відкликає легітимну сесію.

При відсутньому, простроченому, відкликаному або повторно використаному refresh повертається 401 і очищуються обидва cookies. Фронтенд припиняє refresh-цикл та показує login.

Клієнт має робити **один refresh за раз**. Якщо два конкурентні запити використовують ту саму стару cookie, один може отримати 200, а другий виявить replay і відкличе сесію. Single-flight потрібен також між вкладками: наприклад, через Web Locks/BroadcastChannel. Вікна поблажки для повторного refresh немає. Після невизначеного результату через timeout не робіть нескінченні повтори старого refresh.

### 7. Logout: POST /api/v1/auth/logout

```typescript
await fetch(`${API_BASE_URL}/api/v1/auth/logout`, {
  method: 'POST',
  credentials: 'include',
});
```

Logout не потребує чинного access: він може знайти сесію за відомим refresh cookie або перевіреним підписаним access cookie/Bearer JWT, навіть із простроченим exp. Підроблений access не дозволяє відкликати довільну сесію.

Сервер встановлює revokedAt та видає очищення cookies з тими самими Path/Domain/HttpOnly/SameSite/Secure. Відповідь 200: `{"message":"Logged out"}`. Повторний logout або запит без валідних credentials ідемпотентний: також 200 з очищенням cookies. Перевірка Origin усе одно діє.

Після logout access JWT цієї сесії не працює, навіть якщо його exp ще в майбутньому, бо guard читає стан сесії. Logout звичайної пари не зачіпає інші login-сесії користувача. Якщо клієнт одночасно надав credentials різних сесій через header/access cookie/refresh cookie, відкликаються всі підтверджені ними сесії.

Для реального logout потрібен HTTP-запит до сервера. Лише очищення React/store/localStorage не відкликає сесію й не може видалити HttpOnly cookies. Якщо запит logout не дійшов до сервера, UI має показати помилку або повторити logout, а не вважати серверне відкликання завершеним.

### 8. Origin, CSRF та CORS

Cookies надсилаються браузером автоматично, тому cookie-auth mutation (POST/PATCH/DELETE) додатково перевіряє Origin. Login/refresh/logout також проходять цю перевірку. Дозволені точні origins із CORS_ORIGINS і власний origin API; `Origin: null` та довільний сторонній origin відхиляються з 403. Анонімні website endpoints не починають використовувати ERP-cookie як авторизацію.

Браузер сам додає Origin. Для небраузерного клієнта без Origin, який явно працює з cookie jar, передавайте `X-CSRF-Protection: 1`. Це не пароль і не токен доступу: custom header не дозволяє HTML-формі стороннього сайту обійти CORS preflight та перевірку Origin. Без Origin auth POST дозволений також без auth cookies і без заголовка Sec-Fetch-Site — для сумісності з небраузерними клієнтами. Для GET/HEAD/OPTIONS ця перевірка не виконується. На інших захищених mutation-маршрутах вона виконується лише за наявності непорожнього AccessToken або RefreshToken cookie, навіть якщо запит використовує Bearer. Публічні website-маршрути її оминають. Якщо Origin наданий і не дозволений, X-CSRF-Protection не скасовує відмову.

Для cross-origin браузерних запитів потрібні одночасно:

1. `credentials: 'include'` у login/refresh/logout та всіх cookie-auth запитах.
2. Точний origin фронтенду у CORS_ORIGINS; сервер повертає Access-Control-Allow-Credentials: true.
3. Сумісні з вашим розміщенням SameSite/Secure та політики браузера щодо third-party cookies.

Не встановлюйте Cookie або Origin вручну в браузерному fetch. Не передавайте Bearer JWT ERP на signed S3 upload URL: це інший механізм підпису.

### 9. Ролі та акаунти

| Роль | Доступ |
|---|---|
| admin | Усі поточні ERP-модулі та users |
| manager | Бізнес-модулі, контент, звіти та media; без керування users |
| warehouse | materials, warehouses, stock-movements, stock-balances, warehouse-material-settings, production-jobs, reports/low-stock, media та auth/me |
| measurer | measurements, rooms/:roomId/measurements, appointments, media та auth/me |
| installer | appointments, media та auth/me |

Ролі не успадковують дозволи одна одної; типово захищений handler без Roles дозволяє тільки admin. Це доступ на рівні ресурсу: «тільки мої замовлення/виїзди» та multitenancy не реалізовані. UI показує розділи за `/auth/me`, але кожний запит перевіряється сервером незалежно від кнопок.

Користувачів створює admin, а не публічний signup:

```http
POST /api/v1/users
Authorization: Bearer <adminAccessToken>
Content-Type: application/json

{"email":"manager@example.com","displayName":"Менеджер","role":"manager","password":"change-this-example-123","isActive":true}
```

Email unique й нормалізований до lowercase; пароль 12–128 символів, displayName — до 120. IsActive типово true. Password hash обчислюється сервером через salted scrypt, password/passwordHash/authVersion не повертаються в HTTP. В API немає hard delete users. Employee, team membership і user — різні моделі; створення user не створює їх автоматично.

Admin може змінювати role, password, email, isActive через PATCH `/api/v1/users/{id}`. Приклад деактивації:

```http
PATCH /api/v1/users/507f1f77bcf86cd799439011
Authorization: Bearer <adminAccessToken>
Content-Type: application/json

{"isActive":false}
```

| Дія | Вплив на вже видані токени |
|---|---|
| Role change | Наступна перевірка використовує нову роль; refresh/login не обов’язкові |
| Password change | Атомарно збільшує authVersion; попередні access і refresh усіх сесій користувача більше не працюють |
| isActive=false | Збільшує authVersion і блокує login/access/refresh |
| Повторна активація | Не відновлює старі сесії: потрібен новий login |
| Email change | Сесія лишається прив’язаною до id; auth/me поверне новий email, а наступний login потребує нової адреси |
| JWT_SECRET change | Відхиляє старі access-підписи на інстансах із новим secret; opaque refresh-сесії самі по собі не відкликаються і можуть отримати новий access |

Реакція на нову версію/деактивацію відбувається на наступній перевірці, не скасовує вже виконувані handler. Окремого self-service password reset, MFA, OAuth чи списку/керування всіма сесіями в API немає. Сервер не захищає від деактивації/пониження ролі останнього admin; bootstrap існуючого email це не скасує.

### 10. Приклад cookie-фронтенду із single-flight refresh

Приклад не зберігає JWT у localStorage й використовує cookies, встановлені сервером. JSON accessToken для браузерного сценарію ігнорується. Single-flight працює в межах однієї вкладки; для кількох вкладок потрібна додаткова координація.

```typescript
const API_BASE_URL = 'http://localhost:3000';
let refreshing: Promise<void> | null = null;

type Me = { id: string; role: string; email: string };

async function refreshOnce(): Promise<void> {
  if (!refreshing) {
    refreshing = fetch(`${API_BASE_URL}/api/v1/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    }).then(response => {
      if (!response.ok) {
        throw Object.assign(new Error('Refresh failed'), {
          status: response.status,
          retryAfter: response.headers.get('Retry-After'),
        });
      }
    }).finally(() => { refreshing = null; });
  }
  return refreshing;
}

async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const send = () => fetch(`${API_BASE_URL}${path}`, {
    ...init,
    credentials: 'include',
  });
  let response = await send();
  if (response.status === 401) {
    // Один refresh та максимум один повтор запиту. Не обгортайте цим login/refresh/logout.
    await refreshOnce();
    response = await send();
  }
  const data = await response.json();
  if (!response.ok) {
    throw Object.assign(new Error('API request failed'), {
      status: response.status,
      details: data.message,
      retryAfter: response.headers.get('Retry-After'),
    });
  }
  return data as T;
}

async function login(email: string, password: string): Promise<Me> {
  const response = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) throw new Error('Login failed');
  return apiRequest<Me>('/api/v1/auth/me');
}

async function logout(): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/v1/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  });
  if (!response.ok) throw new Error('Logout failed');
  // Тепер очистіть user state/приватний кеш і покажіть форму входу.
}
```

Для мутацій повтор після 401 допустимий, бо AuthGuard не пустив перший запит до бізнес-handler. Не використовуйте загальний retry після 5xx/timeout, зокрема для платежів, і не повторюйте body-потоки, які вже спожиті. 403 не запускає refresh; він означає проблему ролі/Origin. Якщо refresh повернув 401 — завершити клієнтську сесію й показати login, без нескінченного циклу. Для 429 враховуйте Retry-After.

На повному перезавантаженні SPA спочатку викличте `/auth/me`; при 401 виконайте один refresh і повтор me. Пароль для цього не потрібен, поки refresh-сесія дійсна.

### 11. Curl та Swagger

У небраузерному клієнті cookies можна зберігати в локальному cookie jar. Наведені credentials демонстраційні; використайте власні, а файл із токенами не комітьте.

```sh
umask 077
API=http://localhost:3000
curl -c .auth-cookies -H 'Content-Type: application/json' \
  -d '{"email":"admin@example.com","password":"<ваш пароль>"}' "$API/api/v1/auth/login"
curl -b .auth-cookies "$API/api/v1/auth/me"
curl -b .auth-cookies -c .auth-cookies -H 'X-CSRF-Protection: 1' -X POST "$API/api/v1/auth/refresh"
curl -b .auth-cookies -c .auth-cookies -H 'X-CSRF-Protection: 1' -X POST "$API/api/v1/auth/logout"
```

Swagger `/docs` на тому самому API може працювати з HttpOnly cookies: виконайте login через Try it out, потім me/refresh/logout. Браузер приймає Set-Cookie автоматично; JavaScript не може вручну встановити Cookie header через Authorize. Для Bearer-сценарію вставте JSON accessToken у bearer-поле Authorize без повторного префікса Bearer. Якщо тестуєте cookie-сценарій, приберіть прострочений Bearer із Authorize: явний заголовок має пріоритет.

### 12. Помилки й межі реалізації

| Ситуація | Реакція |
|---|---|
| Login 400/401 | Виправити DTO або показати невдалі дані входу; відсутність email/неактивність не розкриваються окремо |
| ERP 401 | Один refresh і повтор; якщо refresh 401 — новий login |
| Refresh 401 | Обидва cookies очищуються; сесія може бути прострочена, відкликана або виявлено replay |
| 403 | Не запускати refresh; перевірити роль або Origin/CORS/CSRF заголовок |
| 429 | Ліміт IP, дочекатися Retry-After |
| 5xx/мережевий timeout | Не вважати, що операція точно не виконалася; не робити нескінченні повтори refresh або фінансового create |

Login обмежений 10 запитами/хв/IP. Refresh і logout мають кожен окремий ліміт 60/хв/IP. Public website API разом — ще один незалежний ліміт 60/хв/IP. Лічильники спільні для Lambda-інстансів; NAT може об’єднувати користувачів під одним IP.

Logout відкликає поточні надані сесії, але окремого endpoint «logout all devices» немає. Зміна пароля/деактивація інвалідовують попередні сесії через authVersion. Вихідні account records сумісні з authVersion=0; після першого впровадження cookie-сесій старі безсесійні access JWT потрібно замінити новим login.

Сервер не зберігає у відкритому вигляді ані пароль, ані refresh secret: пароль — salted scrypt hash, refresh — SHA-256 від випадкового 256-bit secret-токена. TLS, XSS-захист фронтенду та політики cookies браузера все одно залишаються частиною інтеграції. Докладні контракти — [reference.md](docs/reference.md), конфігурація — [operations.md](docs/operations.md).

## Пагінація та сортування

```http
GET /api/v1/customers?page=1&limit=20&sortBy=name&sortOrder=asc&search=Олена
GET /api/v1/orders?stage=measured&sortBy=createdAt&sortOrder=desc
GET /api/v1/appointments?teamId=<id>&sortBy=startsAt&sortOrder=asc
GET /api/v1/public/faq?sortBy=sortOrder&sortOrder=asc
```

Усі списки, включно з вкладеними ресурсами та звітами, повертають `{ items, meta }`. `page`: 1–10000; `limit`: 1–100; типово 1 і 20. Сортування лише за дозволеними полями; додатковий `id` забезпечує стабільний порядок однакових значень. Невідомі query-параметри, поля сортування та некоректні значення повертають 400.

## Перевірки

```sh
npm run typecheck
npm test
npm run format:check
npm run check:lambda-runtime # після build: імпорт handler без require(ESM)
npm run docs:export # OpenAPI JSON + повний Markdown-довідник
npm run docs:check  # посилання, схеми й HTTP-приклади
```

`npm test` сам запускає тимчасову MongoDB replica set. Перший запуск завантажує MongoDB 8.0.16 через `mongodb-memory-server`; локальні або production-дані не використовуються.

За наявності Postman CLI можна також запустити збережену колекцію на тимчасовому сервері:

```sh
RUN_POSTMAN=1 npm test
```

Колекція: `postman/collections/smoke.postman_collection.json`. Хмарна публікація результатів вимкнена; cloud workspace не створюється.

## AWS Lambda

```sh
npm run package
npm run deploy -- --stage dev
```

`serverless.yml` створює Lambda та API Gateway HTTP API у `eu-central-1`. `MONGODB_URI` й `JWT_SECRET` передаються через оточення Serverless/локальний `.env`. Для деплою потрібні AWS credentials і налаштована автентифікація Serverless Framework v4. Код компілюється через `tsc`, щоб зберегти metadata декораторів NestJS; bundling вимкнено.

Для файлів задайте `S3_BUCKET` існуючого bucket. IAM у конфігурації дозволяє GetObject/PutObject лише в `uploads/*` цього bucket. Bucket і його CORS не створюються автоматично. Без S3 решта API працює, а файлові операції повертають 503. Пряме завантаження з браузера потребує дозволених origin, PUT і заголовків Content-Type у CORS bucket.

Не комітьте `.env` чи `.serverless`: згенерована конфігурація містить значення environment, включно із секретами. Забезпечте мережевий доступ Lambda до MongoDB. Вибрані `CORS_ORIGINS` повинні включати адреси обох сайтів.

## Архітектура

[Межі модулів і бізнес-правила](docs/architecture.md), [покриття функціональності](docs/module-map.md). Це один feature-based NestJS-застосунок. `src/main.ts` запускає локальний HTTP-сервер; `src/lambda.ts` повторно використовує застосунок між викликами Lambda.
