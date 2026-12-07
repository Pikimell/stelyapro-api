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

## Авторизація та робота з акаунтами

Нижче описано поточний реалізований механізм і порядок інтеграції фронтенду. Сервер використовує email/password для входу, JWT access token для підтвердження особи та ролі для перевірки доступу до ERP. Вхід підтверджує, **хто користувач**, а роль визначає, **які операції йому дозволені**.

### 1. Які облікові дані для чого потрібні

| Значення | Для чого використовується | Хто його використовує |
|---|---|---|
| MongoDB user/password у MONGODB_URI | Підключення сервера до віддаленої бази | Тільки сервер |
| JWT_SECRET | Підпис і перевірка access tokens | Тільки сервер; не передається фронтенду |
| Email/password ERP-користувача | Вхід через POST /api/v1/auth/login | Людина та форма входу ERP |
| BOOTSTRAP_ADMIN_EMAIL/PASSWORD | Початкове створення ERP-акаунта admin у MongoDB | Сервер під час ініціалізації |
| accessToken | Виклики захищених HTTP-маршрутів після входу | Фронтенд передає його в Authorization |

MongoDB user не є ERP-користувачем. Зміна пароля в MONGODB_URI не змінює пароль входу до ERP. JWT_SECRET також не є паролем адміністратора.

### 2. Створення першого адміністратора

Публічного signup немає. Перший admin створюється під час ініціалізації застосунку за явно заданими environment variables:

```dotenv
BOOTSTRAP_ADMIN_EMAIL=admin@example.com
BOOTSTRAP_ADMIN_PASSWORD=<власний пароль від 12 до 128 символів>
```

Це приклад: вкажіть власні значення у приватному `.env` або deployment environment. Потім запустіть `npm start`. Bootstrap запише користувача у базу, зазначену саме в MONGODB_URI, з такими значеннями:

- email — без крайових пробілів, у нижньому регістрі;
- displayName — Administrator;
- role — admin;
- isActive — true;
- passwordHash — обчислений сервером hash пароля.

Якщо такий email уже існує, bootstrap **не змінює** його пароль, роль, displayName або active-стан. Це не команда скидання пароля й не спосіб повторно активувати акаунт. Повторний запуск з тією самою парою не створює дубліката. Інший email може створити ще одного admin, тому після початкового налаштування bootstrap-пару потрібно прибрати.

Правила конфігурації:

1. Обидві bootstrap-змінні відсутні/порожні — сервер запускається без створення адміністратора.
2. Задана лише одна змінна, невалідний email або пароль коротший за 12 символів — ініціалізація завершується помилкою.
3. Login DTO обмежує пароль 128 символами. Хоча bootstrap перевіряє лише мінімальну довжину, для створюваного акаунта використовуйте діапазон 12–128, щоб він міг пройти звичайний login.
4. Після створення акаунта видаліть **обидві** bootstrap-змінні або залиште обидві порожніми. Видалення лише пароля при залишеному email заблокує наступний старт.

У Lambda bootstrap виконується під час ініціалізації нового застосунку, а не на кожному HTTP-запиті. Зміни deployment environment мають потрапити до Lambda через налаштування/деплой. Якщо локальний API і Lambda використовують одну базу, створений локальним запуском ERP-акаунт буде доступний і для login через Lambda.

### 3. Вхід: POST /api/v1/auth/login

Маршрут публічний: для нього ще не потрібен JWT. Запит надсилається як JSON:

```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "admin@example.com",
  "password": "<ваш пароль>"
}
```

Сервер виконує таку послідовність:

1. Перевіряє спільний IP-ліміт login-запитів.
2. Перевіряє DTO: потрібні email і непорожній рядок password; сторонні поля відхиляються.
3. Нормалізує email: прибирає крайові пробіли й переводить у lowercase. Пароль не обрізається й не переводиться в інший регістр.
4. Шукає користувача з цим email та isActive=true.
5. Перевіряє пароль через scrypt і порівняння hash.
6. Створює підписаний JWT з ідентифікатором користувача.

Успішна відповідь — HTTP 200:

```json
{
  "accessToken": "<підписаний JWT>",
  "tokenType": "Bearer",
  "expiresIn": 3600
}
```

Login не повертає користувача або його роль окремим об’єктом. Після успішного входу фронтенд повинен викликати `/api/v1/auth/me` з отриманим токеном.

Для невідомого email, неправильного пароля та неактивного акаунта повертається однакова відповідь — HTTP 401:

```json
{
  "statusCode": 401,
  "message": "Invalid credentials"
}
```

Невалідний формат email, відсутні поля, пароль довший за 128 символів або невідомі поля тіла запиту повертають 400, а не 401. Повідомлення DTO можуть бути масивом рядків.

### 4. Що містить JWT і скільки він працює

Access token підписується алгоритмом HS256 із JWT_SECRET. Secret має містити щонайменше 32 символи; без валідного secret сервер не запускається.

| Claim | Значення |
|---|---|
| sub | String id користувача з MongoDB; 24 hex-символи ObjectId |
| iat | Момент видачі, Unix time у секундах |
| exp | Завершення строку дії: через 3600 секунд після видачі |
| iss | stelyapro-api |
| aud | stelyapro-erp |

Пароль, passwordHash, email і роль у payload не записуються. JWT підписаний, але не зашифрований: декодування payload на клієнті не є перевіркою підпису або дозволів. UI може використовувати exp для відображення строку сесії, але остаточне рішення про доступ завжди приймає сервер.

Повторні запити не продовжують строк дії токена. Refresh token і endpoint оновлення токена не реалізовані: після expiry користувач має знову увійти через email/password.

Токен не прив’язується до hostname. Якщо різні середовища мають однакові JWT_SECRET, issuer/audience і відповідного користувача в базі, між ними можливе приймання такого токена. Dev/prod не ізолюються автоматично; відповідні secret і MONGODB_URI задаються окремо в environment.

### 5. Виклик захищених маршрутів

Для кожного ERP-запиту фронтенд додає заголовок:

```text
Authorization: Bearer <accessToken>
```

У поточному guard потрібен саме префікс `Bearer` з великою B та один пробіл перед токеном. Не додавайте Bearer двічі. Передавати токен через query-параметр, JSON body, Basic auth або cookie цей механізм не підтримує.

Приклад перевірки поточної сесії:

```http
GET /api/v1/auth/me
Authorization: Bearer <accessToken>
```

Відповідь — HTTP 200:

```json
{
  "id": "507f1f77bcf86cd799439011",
  "role": "admin",
  "email": "admin@example.com"
}
```

`/auth/me` доступний усім п’ятьом активним ERP-ролям. Повертаються тільки id, role та email; displayName у цій відповіді наразі немає.

Перед виконанням захищеного controller handler сервер:

1. Витягує Bearer token із заголовка.
2. Перевіряє підпис HS256, issuer, audience, строк дії та формат sub.
3. Завантажує користувача за sub з MongoDB.
4. Перевіряє, що користувач існує та isActive=true.
5. Додає до request.user актуальні id, role та email з бази.
6. Перевіряє, чи дозволена ця роль для конкретного маршруту.

Відсутній/пошкоджений/прострочений токен, неправильний підпис, issuer/audience, некоректний sub, відсутній або неактивний користувач — 401 Unauthorized. Валідний активний користувач без потрібної ролі — 403 Forbidden.

Користувач перечитується з бази при кожній перевірці захищеного запиту. Зміна ролі або isActive впливає на наступні перевірки, навіть якщо JWT виданий раніше. Це не скасовує запити, що вже пройшли guard і виконуються. При недоступній MongoDB не слід трактувати серверну помилку як доказ неправильного пароля.

### 6. Ролі та доступ

Ролі не утворюють автоматичної ієрархії. Кожен маршрут явно перелічує дозволені ролі; admin включений до всіх поточних ERP-контролерів. За відсутності Roles metadata захищений маршрут типово дозволяється тільки admin. Metadata окремого handler мають пріоритет над metadata класу контролера.

| Роль | Доступ у поточній реалізації |
|---|---|
| admin | Усі поточні ERP-модулі, включно з читанням, створенням і редагуванням users |
| manager | Бізнес-модулі ERP: клієнти, заявки, замовлення, заміри, каталог, кошториси, працівники, календар, виробіток, склад, виробництво, платежі, контент, звіти та media. Керування users недоступне |
| warehouse | materials, warehouses, stock-movements, stock-balances, warehouse-material-settings, production-jobs, reports/low-stock, media та auth/me |
| measurer | measurements, вкладені rooms/:roomId/measurements, appointments, media та auth/me |
| installer | appointments, media та auth/me |

Назви в таблиці — ресурси під `/api/v1`. Наприклад, warehouse має доступ до materials, але це не відкриває йому material-categories, services або catalog-items. Measurer має доступ до замірів, але не отримує автоматично всі маршрути orders/rooms. Точний перелік методів і дозволів наведений для кожної операції в [довіднику API](docs/reference.md).

Це доступ на рівні ресурсу: зараз немає автоматичного обмеження «лише мої замовлення/виїзди», перевірки членства користувача в конкретній бригаді або поділу на компанії. Дозволений користувачу маршрут appointments не фільтрує записи за його employeeId самостійно.

Фронтенд використовує role з `/auth/me`, щоб показувати відповідні розділи та кнопки. Прихована кнопка не є захистом: сервер перевіряє кожний запит незалежно від UI, а клієнт повинен коректно обробляти 403 після зміни ролі.

### 7. Створення інших ERP-користувачів

Після bootstrap інші акаунти створює активний admin через захищений маршрут:

```http
POST /api/v1/users
Authorization: Bearer <adminAccessToken>
Content-Type: application/json

{
  "email": "manager@example.com",
  "displayName": "Менеджер",
  "role": "manager",
  "password": "change-this-example-123",
  "isActive": true
}
```

Пароль у прикладі демонстраційний — оберіть власний. Потрібні email, displayName, role і password; isActive опційний, типово true. Звичайне створення/зміна пароля вимагає 12–128 символів, displayName — непорожній рядок до 120 символів, email — валідна адреса до 254 символів. Окремих правил на великі літери, цифри або спецсимволи немає.

Сервер сам обчислює passwordHash. Передавати власний passwordHash не можна. Email нормалізується до lowercase та має unique index; конфлікт email повертає 409. Створення повертає 201 з id, email, displayName, role, isActive і timestamps, без password/passwordHash. Після цього новий користувач входить звичайним login.

Усі `/users` маршрути доступні тільки admin: GET список, GET `/:id`, POST та PATCH `/:id`. Менеджер не може створити собі адміністратора або змінити власну роль через цей API. Окремого маршруту саморедагування профілю чи зміни власного пароля для інших ролей немає.

Employee і user — різні моделі. Створення ERP-акаунта автоматично не створює employee, не додає його до team і не призначає виїздів. За потреби admin/manager створює employee окремо та зв’язує його через userId.

### 8. Зміна ролі, пароля та деактивація

Роль змінює admin:

```http
PATCH /api/v1/users/507f1f77bcf86cd799439011
Authorization: Bearer <adminAccessToken>
Content-Type: application/json

{"role":"warehouse"}
```

Деактивація:

```http
PATCH /api/v1/users/507f1f77bcf86cd799439011
Authorization: Bearer <adminAccessToken>
Content-Type: application/json

{"isActive":false}
```

Зміна пароля адміністратором:

```http
PATCH /api/v1/users/507f1f77bcf86cd799439011
Authorization: Bearer <adminAccessToken>
Content-Type: application/json

{"password":"new-example-password-123"}
```

Відповіді PATCH — 200 з оновленим користувачем без hash. Передавайте тільки змінювані поля; null не очищає поле. У поточному API немає hard delete користувача — для припинення доступу використовуйте isActive=false.

| Дія | Що відбувається з уже виданим JWT |
|---|---|
| Зміна role | JWT продовжує підтверджувати id, але наступна перевірка використовує нову роль з MongoDB |
| isActive=false | Наступна захищена перевірка повертає 401; новий login також повертає 401 |
| isActive=true після деактивації | Старий непрострочений JWT може знову працювати: blacklist/token version відсутні |
| Зміна password | Старий JWT не відкликається й може працювати до expiry; наступний login потребує нового пароля |
| Зміна email | JWT прив’язаний до id; наступний auth/me поверне новий email, а login потребує нової адреси |
| Зміна JWT_SECRET | Інстанси з новим secret відхиляють старі підписи. Нове значення потрібно узгоджено застосувати до всіх інстансів |

Сервер наразі не захищає від деактивації або пониження ролі останнього admin, зокрема самим цим admin. Перед такою зміною потрібно мати інший активний адміністративний акаунт; bootstrap з email існуючого користувача доступ назад не поверне.

### 9. Поведінка фронтенду після входу

Послідовність для ERP:

1. Показати форму email/password.
2. Виконати login без попереднього JWT.
3. Отримати accessToken та expiresIn.
4. Викликати `/auth/me`, щоб перевірити сесію й отримати актуальну роль.
5. Показати доступні для цієї ролі розділи; до кожного ERP-запиту додавати Bearer token.
6. На 401 очистити клієнтську сесію та показати форму входу. Автоматичного refresh немає.
7. На 403 показати повідомлення про відсутність дозволу; не повторювати login без потреби. За зміни ролі можна повторно отримати `/auth/me` та оновити UI.
8. На 429 дочекатися Retry-After; на 5xx/мережевій помилці показати проблему сервера/мережі, а не «неправильний пароль».

Нижче мінімальний приклад для браузерного фронтенду. Це приклад інтеграції, а не готовий frontend-модуль у репозиторії. Він тримає токен тільки в пам’яті: після повного перезавантаження сторінки потрібен новий login.

```typescript
const API_BASE_URL = 'http://localhost:3000'; // Для ERP задайте URL свого API.
let accessToken: string | null = null;

type Me = { id: string; role: string; email: string };

function logout(): void {
  accessToken = null;
  // Також очистіть user state, кеш приватних даних і поверніть UI до форми входу.
}

async function apiRequest<T>(
  path: string,
  options: { method?: string; body?: unknown } = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  const data = await response.json();

  if (response.status === 401) logout();
  if (!response.ok) {
    // UI обробляє status, message та retryAfter окремо для 400/401/403/429/5xx.
    throw Object.assign(new Error('API request failed'), {
      status: response.status,
      message: data.message ?? 'API request failed',
      retryAfter: response.headers.get('Retry-After'),
    });
  }
  return data as T;
}

async function login(email: string, password: string): Promise<Me> {
  logout();
  const result = await apiRequest<{
    accessToken: string;
    tokenType: 'Bearer';
    expiresIn: number;
  }>('/api/v1/auth/login', { method: 'POST', body: { email, password } });

  accessToken = result.accessToken;
  try {
    return await apiRequest<Me>('/api/v1/auth/me');
  } catch (error) {
    logout();
    throw error;
  }
}
```

Для production API_BASE_URL має вказувати на ваш HTTPS API. Коли ERP і сервер мають різні origin, origin ERP потрібно додати до CORS_ORIGINS. CORS не підписує JWT й не замінює серверні guards.

Backend не встановлює сесійну cookie. Самого `credentials: 'include'` для входу недостатньо: чинний контракт потребує Authorization header. Якщо фронтенд обирає інше зберігання токена, він сам реалізує його життєвий цикл; сервер не синхронізує сесії різних вкладок і не надає session storage endpoint. Пароль та JWT_SECRET не потрібні для звичайних запитів після login; не додавайте їх до кожного запиту.

### 10. Logout, завершення сесії та відновлення доступу

Серверного `/auth/logout` немає. Logout у прикладі — видалення accessToken та приватного стану на клієнті. Він не відкликає копії цього JWT на інших пристроях/вкладках; такі копії можуть працювати до expiry, доки акаунт активний і підпис приймається сервером.

Втрачені дані доступу зараз обробляє інший активний admin через PATCH `/users/:id` із новим password. Email-листів, forgot/reset-password tokens або публічного password reset endpoint немає. Bootstrap не відновлює вже існуючий акаунт.

Наразі також немає refresh tokens, переліку активних сесій, «вийти з усіх пристроїв», відкликання окремого JWT, OAuth/Google login, MFA чи email verification. Ці функції не слід показувати у фронтенді як доступні без окремої реалізації backend-контрактів.

### 11. Ліміти та типові помилки авторизації

Login має окремий ліміт 10 запитів за хвилину на IP; усі `/api/v1/public/*` разом — 60 за хвилину на IP. Це незалежні fixed-window лічильники в MongoDB, спільні для Lambda-інстансів. У login-ліміт потрапляють і успішні, і неуспішні запити, включно з помилками DTO. Для користувачів за одним NAT ліміт може бути спільним.

При перевищенні повертаються HTTP 429 і заголовок Retry-After із кількістю секунд до кінця поточної хвилини. Цей механізм не є account lockout: неактивний/заблокований акаунт через isActive і тимчасовий IP-ліміт — різні речі. Інші ERP-маршрути цей guard зараз не обмежує таким лічильником.

| Ситуація | Очікувана поведінка фронтенду |
|---|---|
| Login 400 | Показати помилки email/password або невідомих полів |
| Login 401 | Показати загальне повідомлення про невдалі дані входу; не стверджувати, чи існує email |
| Захищений запит 401 | Очистити сесію й запросити новий вхід; перевірити expiry, заголовок і active-стан |
| Захищений запит 403 | Користувач автентифікований, але роль не дозволяє операцію; показати відмову доступу |
| Створення/зміна user 409 | Email конфліктує з іншим акаунтом; не повторювати create без зміни даних |
| 429 | Виконати затримку за Retry-After; не запускати нескінченний retry login |
| 5xx або мережевий збій | Показати проблему сервера/мережі; не перетворювати її автоматично на помилку пароля |
| JWT працює локально, але не в Lambda | Звірити environment JWT_SECRET, issuer/audience та існування/active-стан користувача у відповідній базі |

### 12. Паролі та межі публічного доступу

Звичайний create/update user не зберігає password у відкритому вигляді: сервер генерує випадкову 16-byte salt, отримує 64-byte scrypt key і записує passwordHash у форматі salt:hash. Перевірка використовує timingSafeEqual для ключів однакової довжини. Password hash типово не вибирається Mongoose-запитами; login вибирає його явно для перевірки. HTTP-серіалізація додатково прибирає password/passwordHash із відповідей, включно зі списками.

Публічні website-маршрути не потребують JWT: читання published-контенту, попередній калькулятор, створення lead та download медіа, дозволених published portfolio. Це не дає публічного доступу до ERP-даних. Status `GET /` і Swagger `/docs`/`/docs-json` також відкриті.

За замовчуванням будь-який новий NestJS controller handler проходить глобальні AuthGuard і RolesGuard. Щоб зробити його публічним, розробник явно додає Public metadata; для розширення доступу — Roles. Додавання нового endpoint потрібно супроводжувати перевіркою відповідних guards і Swagger-опису.

### 13. Перевірка через Swagger

1. Відкрити `/docs` на потрібному сервері.
2. Розгорнути POST `/api/v1/auth/login`, натиснути Try it out і надіслати власні email/password.
3. Скопіювати тільки значення accessToken з відповіді 200.
4. Натиснути Authorize та вставити токен у bearer-поле без додаткового префікса Bearer; Swagger додає його до Authorization header.
5. Виконати GET `/api/v1/auth/me` й перевірити id/role/email.
6. Викликати потрібний ERP-маршрут. 403 означає перевірку дозволів ролі, а не обов’язково проблему токена.

Повні поля auth/users DTO, коди відповідей і дозволи інших маршрутів також доступні в [довіднику API](docs/reference.md); деталі environment та Lambda — в [посібнику експлуатації](docs/operations.md).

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
