# Запуск, конфігурація та експлуатація

Цей документ описує поточні файли репозиторію. Фактичне AWS-розгортання й перевірка S3 ще не виконувалися; локальні перевірки наведені в [verification.md](verification.md).

## 1. Передумови

- Node.js 22 або новіший і npm; у Lambda налаштовано nodejs22.x.
- MongoDB із replica set (локально або Atlas). Standalone MongoDB не підтримує потрібні багатодокументні транзакції.
- Docker із Compose потрібен лише для наданого локального compose.yml. Якщо MongoDB уже доступна, Docker не потрібен.
- AWS credentials і доступ до Serverless Framework v4 потрібні тільки для пакування/розгортання відповідними CLI-командами.
- S3 bucket і credentials/IAM з правами на нього потрібні лише для файлових операцій.

База не має SQL-міграцій. Mongoose створює колекції й ініціалізує описані індекси до приймання запитів. Поточна реалізація потребує права створювати колекції та індекси. Зміна вже наявних індексів автоматично не видаляє старі: окремого механізму міграцій індексів немає.

## 2. Змінні середовища

Скопіюйте `.env.example` в `.env`. `dotenv/config` завантажує файл у локальному процесі; явно задані process environment values мають пріоритет.

| Змінна | Обов’язкова | Значення / поведінка |
|---|---|---|
| PORT | ні | HTTP-порт локального запуску, типово 3000; Lambda його не використовує |
| MONGODB_URI | так | URI з назвою бази та налаштуваннями replica set/Atlas; без нього запуск завершується помилкою |
| JWT_SECRET | так | Не менше 32 символів; спільний секрет підпису й перевірки HS256; його зміна робить старі JWT недійсними |
| CORS_ORIGINS | ні | CSV точних origin, наприклад `http://localhost:3001,http://localhost:3002`; пробіли обрізаються; без значення CORS не вмикається |
| S3_BUCKET | ні | Назва існуючого bucket, не ARN і не URL; без нього upload/download не працюють |
| AWS_REGION | ні локально | StorageService бере це значення або eu-central-1; у Lambda AWS надає runtime region |
| BOOTSTRAP_ADMIN_EMAIL | ні | Використовується разом із bootstrap password; email нормалізується до lowercase |
| BOOTSTRAP_ADMIN_PASSWORD | ні | Не менше 12 символів; створює нового admin тільки якщо email ще не існує |
| NODE_ENV | ні локально | Serverless передає production; не вимикає Swagger і не змінює правила доступу |

Для bootstrap обидва значення мають бути задані та валідні або обидва порожні/відсутні. Заданий лише один параметр зупиняє запуск. Існуючий акаунт не отримує новий пароль чи роль через bootstrap. Після першого створення приберіть bootstrap-пару з deployment environment.

Згенерувати JWT secret локально:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Збережіть результат у власному `.env`/secret store. Під час інтеграції HTTP-запитів не передавайте цей secret фронтенду: фронтенд отримує лише accessToken після login.

## 3. Локальний запуск

```sh
npm ci
cp .env.example .env
# Заповніть JWT_SECRET і, для першого запуску, bootstrap-пару.
docker compose up -d --wait
npm run start:dev
```

API запускається на host, а MongoDB — у контейнері. URI з `.env.example`:

```text
mongodb://127.0.0.1:27017/stelyapro?replicaSet=rs0
```

Compose запускає `mongod --replSet rs0`, а healthcheck ініціалізує single-node replica set із host `localhost:27017`. Це конфігурація для API на локальному host. Якщо пізніше перенесете сам API в контейнер, потрібно змінити URI та advertised replica-set host відповідно до мережі контейнерів.

Порт 27017 прив’язаний до loopback. Дані зберігаються в named volume mongodb_data і переживають звичайний `docker compose down`. Для зупинки використовуйте `docker compose down`; видалення volume — окрема операція з втратою локальних даних.

Перевірка:

```sh
curl -i http://localhost:3000/
curl -i http://localhost:3000/docs-json
```

`GET /` повертає `{"status":"ok"}`. Це liveness: він не виконує новий ping бази на кожний запит і не є readiness-перевіркою після втрати MongoDB-з’єднання. Для звичайної роботи база має бути доступною.

У браузері відкрийте `http://localhost:3000/docs`. Виконайте login і в Authorize вставте accessToken. Сценарій створення даних — [workflow.md](workflow.md).

Збірка без watch:

```sh
npm run build
npm start
```

Build очищає dist, потім компілює TypeScript через tsc; це виключає застарілі артефакти видалених файлів.

## 4. Інтеграція двох сайтів

ERP надсилає Bearer JWT на захищені `/api/v1` маршрути. Клієнтський сайт використовує `/api/v1/public` без JWT. Не додавайте ERP-токен до публічного bundle.

CORS_ORIGINS містить origin обох фронтендів, наприклад `https://example.com,https://erp.example.com`: лише scheme/host/port, без шляхів і завершального `/`. Це список точних значень, не список масок. CORS є політикою браузера й не замінює серверну автентифікацію.

Поточна рольова модель працює на рівні ресурсу. Measurer/installer бачать доступні їм календарні записи без фільтра «тільки мої». Ролі не успадковують дозволи одна одної; точний список для кожного маршруту наведено у reference.md. Складніші обмеження за об’єктом/компанією/призначенням не реалізовані; multitenancy немає.

У UI зберігайте поточні page/limit/sortBy/sortOrder разом із фільтрами. При зміні фільтрів зазвичай повертайте page до 1. При meta.totalPages=0 показуйте порожній стан. При видаленні draft item або зміні статусу повторно завантажте відповідний список: offset pagination не фіксує snapshot між HTTP-запитами.

Для 401 запропонуйте повторний login. Для 403 поясніть обмеження ролі. Для 400 показуйте message або масив повідомлень валідації. Для 409 перечитайте документ і лише потім повторюйте дозволену операцію. Для 429 використовуйте Retry-After; спільне обмеження public маршрутів — 60 запитів за хвилину на IP, login — 10, fixed windows.

## 5. AWS Lambda та API Gateway

Конфігурація `serverless.yml`:

| Параметр | Поточне значення |
|---|---|
| service | stelyapro-api |
| stage | `--stage` або dev |
| provider region | eu-central-1 |
| runtime | nodejs22.x |
| memorySize | 512 MiB |
| timeout | 29 секунд |
| handler | dist/lambda.handler |
| trigger | API Gateway HTTP API, wildcard event |
| build | tsc перед package/deploy; esbuild вимкнено |

Передайте MONGODB_URI та JWT_SECRET через environment CI/CLI або локальний `.env`. Дані локальної MongoDB не копіюються до AWS: Lambda повинна мати мережевий доступ до окремої бази/Atlas. URI `127.0.0.1` не вказує на вашу робочу машину з Lambda.

```sh
npm run package
npm run deploy -- --stage dev
```

Package створює артефакти в `.serverless`, але не розгортає AWS-ресурси. Deploy змінює AWS-інфраструктуру. Після власного deploy перевірте URL, який поверне Serverless: `/`, `/docs`, login, читання списку та транзакційну операцію на тестових даних.

Зверніть увагу: stage вибирає deployment stack, але **не** додає автоматично stage-суфікс до назви MongoDB-бази чи S3 bucket. Для dev/prod задавайте окремі URI/назви bucket самостійно. У поточному YAML region заданий eu-central-1; зміна регіону потребує узгодження конфігурації bucket та deployment.

S3_BUCKET для IAM підставляється через `${env:S3_BUCKET, 'stelyapro-unconfigured'}`. Якщо розгортаєте без S3, залиште цю змінну відсутньою в deployment environment і приберіть порожній рядок S3_BUCKET із deployment `.env`, щоб застосувався fallback. Порожнє значення та відсутня змінна — різні випадки підстановки. Для deployment із файлами задайте реальну назву bucket.

У Lambda застосунок і MongoDB-з’єднання повторно використовуються між викликами в одному runtime. Кожен новий runtime ініціалізує власне з’єднання та індекси. Бізнес-транзакції мають бюджет 20 секунд і maxCommitTimeMS=5000; Lambda timeout — 29 секунд. Відповідь на timeout не доводить відсутність commit: перед повтором фінансових create-запитів перевіряйте стан.

Swagger `/docs` і `/docs-json` залишаються відкритими також при NODE_ENV=production. Автоматичного перемикача для закриття документації немає.

## 6. S3 upload / confirm / download

Bucket створюється окремо. У Lambda IAM role вже оголошені s3:PutObject і s3:GetObject на `arn:aws:s3:::<bucket>/uploads/*`. HeadObject використовує право читання. Код не видає дозволів ListBucket, DeleteObject або створення bucket.

Для локального доступу налаштуйте credentials стандартного AWS SDK provider chain у власному середовищі. У коді ключів немає. У bucket CORS додайте точні origin фронтендів, PUT для завантаження й потрібні заголовки. Приклад для заміни власними origin:

```json
[
  {
    "AllowedOrigins": ["http://localhost:3001", "http://localhost:3002"],
    "AllowedMethods": ["PUT", "GET", "HEAD"],
    "AllowedHeaders": ["Content-Type"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 300
  }
]
```

Завантаження:

```http
POST /api/v1/media
Authorization: Bearer <token>
Content-Type: application/json

{"mimeType":"image/jpeg","sizeBytes":123456,"originalName":"project.jpg"}
```

Відповідь 201 містить file.id, uploadUrl, expiresIn=300, method=PUT і headers. Це не multipart endpoint. Передайте байти файла безпосередньо на signed uploadUrl з відповідним Content-Type і тією самою довжиною. У браузері Content-Length встановлює сам браузер — не намагайтеся вручну задавати заборонений заголовок через fetch.

Потім `POST /media/<id>/confirm` із `{}`. Сервер звіряє розмір і ContentType із S3 metadata; невідповідність — 400, недоступна metadata — 503. Дозволені JPEG, PNG, WebP, PDF, від 1 байта до 20 MiB включно. Розширення originalName не визначає дозволений тип. Вміст не декодується й не сканується на сервері.

`GET /media/<id>/download` повертає `{url, expiresIn:300}` для ready-файла; підписаний GET використовує Content-Disposition: attachment. Public download дозволений тільки для reference з published portfolio, але сама вже видана signed URL діє до expiry навіть після зняття публікації. Signed URL не слід зберігати як постійний URL у базі фронтенду — зберігайте mediaFileId і отримуйте нову URL за потреби.

Окремого видалення файлів, автоматичного очищення pending uploads та орфанів зараз немає. Confirm перевіряє metadata, а не незмінність вмісту: дійсна presigned PUT може повторно записати той самий key до завершення її строку.

## 7. Помилки й діагностика

| Симптом | Що перевірити |
|---|---|
| MONGODB_URI is required | Відсутнє значення URI; для API воно обов’язкове |
| JWT_SECRET must contain at least 32 characters | Заповнення environment та довжину secret |
| Set a valid BOOTSTRAP... | Обидва параметри bootstrap мають бути задані разом; пароль від 12 символів |
| MongoServerSelectionError / connection refused | Доступність MongoDB, URI, replicaSet name, мережу/доступ Atlas; локально `docker compose logs mongodb` |
| Transaction numbers are only allowed... | Підключення до standalone MongoDB замість replica set |
| Index conflict / duplicate key при старті | Стан індексів та вже наявні дублікати; автоматичного виправлення даних немає |
| 401 при правильному паролі | Нормалізований email, active-стан акаунта, дійсність JWT/issuer/audience; bootstrap не скидає пароль існуючого акаунта |
| 400 sortBy/filter | Дозволені поля конкретного ресурсу в api.md/reference.md; direction тільки asc/desc |
| 400/409 на записі | Поточний status/stage; immutable accepted/posted/ready записи не редагуються звичайним PATCH |
| 429 | Retry-After; спільний IP за NAT також спільно витрачає ліміт |
| S3 503 | S3_BUCKET, об’єкт після PUT, права HeadObject/GetObject і доступність сервісу |
| S3 signature/CORS error у браузері | Збіг Content-Type, розміру, key, expiry і точного origin; не змінювати signed URL |
| Lambda timeout / 5xx | Логи, доступ до MongoDB, час ініціалізації/індексів; після timeout спочатку перечитати стан бізнес-операції |

Помилки HTTP мають `{statusCode,message}` без stack trace; непередбачені помилки логуються сервером. Не публікуйте environment, access tokens, signed URLs або raw credentials у логах клієнта/issue.

## 8. Оновлення документації

Джерело HTTP-контрактів — DTO, контролери та `src/config/openapi.config.ts`. Обмеження полів документує той самий Field-декоратор, який підключає валідацію. Дозволені ролі для Swagger зчитуються з metadata guards, а не з окремої ручної матриці.

```sh
npm run docs:export
npm run docs:check
```

Команда збирає проєкт, запускає ізольовану тимчасову MongoDB, формує `docs/openapi.json` і генерує `docs/reference.md`. Вона явно вимикає bootstrap адміністратора й не використовує MONGODB_URI/JWT_SECRET з вашого робочого `.env` для export-застосунку. Перший запуск може завантажити тестовий MongoDB binary. Live `/docs-json` і snapshot мають спільну функцію побудови документа.

Після ручного редагування OpenAPI для дослідження довідник можна перебудувати `npm run docs:reference`, але такі зміни JSON не збережуться при наступному export. Редагуйте source annotations/config, а не генеровані reference.md/openapi.json.

Postman smoke collection має власні підтримувані assertions і не перезаписується генерацією довідника. Для перевірок використовуйте `npm test` та, якщо CLI встановлено, `RUN_POSTMAN=1 npm test`. Поточні тести не замінюють QA реального S3/деплою — межі перевірок явно перелічені в verification.md.
