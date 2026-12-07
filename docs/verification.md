# Перевірка реалізації

Дата: 2026-12-07. Локальний запуск, без production-даних і без розгортання в AWS.

| Перевірка | Результат |
|---|---|
| TypeScript `npm run typecheck` | PASS |
| Збірка | PASS |
| `npm run format:check` | PASS |
| `RUN_POSTMAN=1 npm test` | 21/21 тестів; реальна тимчасова MongoDB 8.0.16 replica set |
| Postman smoke collection | 8 запитів, 12/12 assertions, локально; без cloud publication |
| OpenAPI export | 99 HTTP paths; `docs/openapi.json` |
| `npm audit` | 0 vulnerabilities |
| Serverless package | PASS, з локальними перевірочними environment values |
| Lambda ZIP | 65.7 MiB uncompressed; entrypoint наявний, .env/test/docs/dev dependencies виключені |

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

S3 upload/HeadObject/download не перевірялися проти реального AWS. Перевірено контрольовану відповідь 503 без конфігурації S3 та відсутність публічного доступу до неоприлюднених media. AWS IAM, bucket CORS, мережа MongoDB Atlas і deployment залишаються середовищними перевірками. Docker Compose конфігурацію не запускали: Docker у поточному середовищі відсутній; MongoDB-тести використовували mongodb-memory-server.

Формула лінійної усадки — явне MVP-припущення; виробництво повинно підтвердити її перед використанням фактичного розкрою.
