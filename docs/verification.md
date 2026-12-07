# Перевірка реалізації

Дата: 2026-12-07. Початкова перевірка виконувалася локально без production-даних; подальші перевірки підключення та чинної Lambda наведено нижче.

| Перевірка | Результат |
|---|---|
| TypeScript `npm run typecheck` | PASS |
| Збірка | PASS |
| `npm run format:check` | PASS |
| `RUN_POSTMAN=1 npm test` | 22/22 тестів; реальна тимчасова MongoDB 8.0.16 replica set |
| Postman smoke collection | 8 запитів, 12/12 assertions, локально; без cloud publication |
| OpenAPI export | 99 HTTP paths; `docs/openapi.json` |
| `npm audit` | 0 vulnerabilities |
| Serverless package | PASS для базової реалізації 4b8e531, з локальними перевірочними environment values |
| Lambda ZIP | Базова реалізація 4b8e531: 65.7 MiB uncompressed; entrypoint наявний, .env/test/docs/dev dependencies виключені |

Перевірені сценарії: пагінація та whitelist сортування для всіх верхньорівневих списків; стабільність рівних значень; невідомі query-параметри; JWT, ролі, вимкнені акаунти та редагування DTO; відсутність password hash у відповідях; серверний калькулятор; ідемпотентна конвертація lead; версії/геометрія замірів; ціни та собівартість snapshot; незмінність accepted estimate; конкурентне прийняття версій; історія членства бригад; календар, робочі зміни й виробіток; складське проведення/reverse; конкурентне запобігання overspending; повний rollback при помилці другого матеріалу; виробництво; оплати/refund/борг; фінансові звіти; published-only контент; Mongo-backed rate limits; Lambda HTTP API v2 cold/warm із JWT та пагінацією.

Відтворення:

```sh
npm ci
npm run typecheck
npm run format:check
npm test
# Додатково за наявності Postman CLI:
RUN_POSTMAN=1 npm test
npm run docs:export
# Для package потрібні MONGODB_URI, JWT_SECRET та доступ до Serverless Framework:
npm run package
```

S3 upload/HeadObject/download не перевірялися проти реального AWS. Перевірено контрольовану відповідь 503 без конфігурації S3 та відсутність публічного доступу до неоприлюднених media. AWS IAM, bucket CORS, мережа MongoDB Atlas і deployment залишаються середовищними перевірками. MongoDB-тести використовували mongodb-memory-server без Docker. Конфігурацію Compose прибрано; npm start використовує віддалений MONGODB_URI.

Формула лінійної усадки — явне MVP-припущення; виробництво повинно підтвердити її перед використанням фактичного розкрою.


## Перевірка деталізації документації

- OpenAPI та live Swagger використовують одну функцію createOpenApiDocument.
- Описані всі 151 HTTP-операція на 99 шляхах і 118 схем; кожна операція має опис доступу та JSON-схему успішної відповіді.
- Ролі зчитуються з актуальних metadata контролерів/guards; окремо перевірені public login, users/admin і materials/warehouse.
- Виправлені Swagger-типи page/limit/sortBy, додані numeric bounds, patterns грошей/кількостей, довжини рядків, розміри масивів, 401 для неправильного login та Retry-After для 429.
- `npm run docs:check`: 32 HTTP-приклади перевірені через реальні DTO/class-validator без звернення до зовнішніх сервісів; 1014 локальних посилань, JSON-приклади й усі schema references коректні.
- Експорт документації перевірений за наявності локального .env: bootstrap для export-застосунку явно вимкнений, використовується тимчасова MongoDB.
- Повторний `RUN_POSTMAN=1 npm test`: 22/22 тестів, Postman 8 запитів і 12/12 assertions. Додана перевірка upload DTO: 2 MB проходять валідацію до контрольованого S3 503, 0 байтів і понад 20 MiB відхиляються з 400. Фактичні S3 uploads при цьому не виконуються.

`npm run docs:export` генерує OpenAPI та reference.md; `npm run docs:check` перевіряє актуальний snapshot і приклади. Написані від руки workflow.md/operations.md звірені з сервісами й конфігурацією, але не є окремо виконаним AWS deployment.

## Запуск із віддаленою MongoDB

`npm start` тепер виконує збірку перед запуском і використовує MONGODB_URI з environment/`.env`. Docker Compose вилучено, приклад environment описує віддалений кластер. Перевірено фактичний запуск команди й відповідь HTTP 200 у smoke-перевірці з явно переданим URI ізольованої тестової бази; Docker не використовувався. Підключення до робочої віддаленої бази та її credentials цією перевіркою не перевірялися, тестові записи в неї не створювалися. `docs:check` і перевірка форматування пройшли.

Окрема перевірка підключення 2026-12-07: після видалення успадкованого локального replicaSet=rs0 з приватного SRV URI успішні MongoClient.connect і команда ping до віддаленої бази. Застосунок із bootstrap/ініціалізацією індексів для цієї перевірки не запускався; тестових записів не створювали. URI та credentials у документації не зберігаються.

## Виправлення чинної AWS Lambda

CloudWatch зафіксував ERR_REQUIRE_ESM під час імпорту @nestjs/jwt 12, до старту NestJS. Локально такий самий збій відтворено прапорцем --no-experimental-require-module. Залежність замінено на CommonJS-сумісну @nestjs/jwt 11.0.2; package/deploy тепер мають обов’язкову перевірку імпорту handler.

- 22/22 тестів пройшли на Node.js 22.23.5 із вимкненим require(ESM), включно з auth, JWT, HTTP, Lambda cold/warm і Postman 12/12 assertions.
- Готовий ZIP розпаковано й окремо завантажено його dist/lambda.js на Node.js 22.23.5 з тим самим прапорцем — PASS.
- Оновлено код чинної stelyapro-api-dev-api в eu-central-1 із перевіркою RevisionId; попередній ZIP збережено локально для можливого rollback.
- За адресою https://u76lmiba9d.execute-api.eu-central-1.amazonaws.com перевірені /, /docs, /docs-json, /docs/swagger-ui.css, /docs/swagger-ui-bundle.js, /docs/swagger-ui-init.js — усі HTTP 200. OpenAPI містить 99 шляхів.
- У браузері відобразилися Swagger UI, заголовок StelyaPro API, Authorize та операції. Під час smoke-перевірки бізнес-записи не створювалися; старт Lambda виконує штатну ініціалізацію індексів.

Це перевірка працездатності deployment і документації, не повний повтор бізнес-сценаріїв на робочій віддаленій базі. S3-операції в AWS залишаються неперевіреними.


## Cookie-сесії, refresh та logout (2026-12-07)

Нова реалізація перевірена локально на Node.js 22.23.5 з `--no-experimental-require-module`: 35/35 тестів із RUN_POSTMAN=1, включно з Postman smoke. Ізольована тимчасова MongoDB replica set; робочі акаунти й віддалена база не змінювалися.

Перевірені HttpOnly/Secure/SameSite/Path/Domain cookie, пріоритет Authorization над AccessToken cookie, завершення строку access, транзакційна ротація refresh, відкликання всієї сесії при replay/конкурентному refresh, абсолютний строк сесії, ідемпотентний logout та негайна відмова відкликаному access. Окремо перевірені зміна пароля/деактивація, CSRF Origin, credentialed CORS, rate limits, відсутність raw refresh у JSON/БД та формат cookie в API Gateway HTTP API v2 для login/refresh/logout.

OpenAPI: 153 операції, 101 шлях, 119 схем. docs:check перевірив 35 DTO-прикладів та 1032 локальних посилання. Перевірка CommonJS імпорту Lambda пройшла; npm audit --omit=dev: 0 вразливостей.

Ця зміна ще не розгорнута в AWS. Попередні live-перевірки вище стосуються попереднього deployment. Після deploy потрібен повторний login: старі JWT без sid/type більше не приймаються. Browser-перевірка cookie на реальному домені фронтенду залишається перевіркою deployment; SameSite та CORS задаються відповідно до його адреси.
