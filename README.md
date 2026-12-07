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
- `/api/v1/auth/login` — отримання JWT.
- `/api/v1/auth/me` — поточний користувач.

Основні контракти та приклади: [docs/api.md](docs/api.md). Повний знімок API: [docs/openapi.json](docs/openapi.json).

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
