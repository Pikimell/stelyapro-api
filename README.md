# StelyaPro API

Мінімальний REST API: NestJS 11, TypeScript, Express, Swagger, MongoDB/Mongoose та AWS Lambda.

## Локальний запуск

Потрібні Node.js 22+ та npm.

```sh
npm ci
cp .env.example .env
npm run start:dev
```

- `GET http://localhost:3000/` — `{ "status": "ok" }` (перевірка запуску API, не готовності MongoDB).
- `http://localhost:3000/docs` — Swagger UI.
- `http://localhost:3000/docs-json` — OpenAPI JSON.

`PORT` за замовчуванням — `3000`. Задайте `MONGODB_URI` у `.env`, щоб підключити MongoDB. Без URI сервер працює без бази. Якщо URI заданий, доступна база потрібна для запуску. Моделей і бізнес-ендпоінтів поки немає.

Глобальний `ValidationPipe` налаштований із `class-validator` та `class-transformer`: майбутні DTO мають бути класами з декораторами валідації; невідомі поля відхиляються. Celebrate не потрібен. Swagger-декоратори додавайте до нових ендпоінтів і DTO.

## Збірка та AWS Lambda

```sh
npm run typecheck
npm run build
npm start
npm run package
npm run deploy -- --stage dev
```

Для package/deploy потрібна автентифікація Serverless Framework v4 (акаунт або ключ); для розгортання — налаштовані AWS credentials. Деплой створює Lambda та API Gateway HTTP API у `eu-central-1`. Регіон і параметри змінюються у `serverless.yml`. Команди package/deploy спочатку компілюють TypeScript через `tsc`, зберігаючи metadata декораторів NestJS; bundling вимкнено.

Для Lambda `MONGODB_URI` береться з оточення запуску Serverless (або локального `.env`). Не комітьте `.env` чи `.serverless`: пакет і згенерована конфігурація можуть містити секрети. Сам `.env` не входить у Lambda ZIP. Для MongoDB Atlas забезпечте мережевий доступ із Lambda.

`src/main.ts` запускає HTTP-сервер локально, `src/lambda.ts` адаптує той самий застосунок до Lambda та повторно використовує його між викликами. Swagger UI використовує локальні статичні ресурси встановленого пакета. Автентифікація та бізнес-логіка ще не додані; `/docs` публічний.

## Архітектура

Feature-based модульний моноліт NestJS: [детальний опис](docs/architecture.md), [карта функціональності та моделей](docs/module-map.md). Бізнес-модулі в `src/modules` підключені як порожні NestJS-модулі; файли-заготовки позначені коментарями та ще не створюють маршрутів, схем або провайдерів. Вихідний опис вимог: [моделі та REST API](stelyapro-database-rest-api.md).
