# Перевірка реалізації

Дата: 2026-12-07. Локальний запуск, без production-даних і без розгортання в AWS.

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
