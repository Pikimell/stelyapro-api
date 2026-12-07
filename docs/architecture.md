# Архітектура StelyaPro API

## Структура

Feature-based модульний моноліт: один NestJS-застосунок і одна MongoDB для сайту та ERP. Файли згруповані за функціональністю, а не за глобальними шарами controllers/services/schemas.

```text
src/
  main.ts, lambda.ts, app.ts, app.module.ts
  config/                    # спільна валідація та Swagger
  common/
    decorators/              # public, roles, current user, list response
    dto/                     # пагінація, метадані сторінки
    guards/                  # JWT, ролі, Mongo-backed rate limits
    filters/                 # безпечний формат помилок
    interceptors/            # transport serialization, приховування секретів
    persistence/             # механіка запитів, whitelist sort/filter
    security/                # scrypt password hashes
    types/                   # Decimal.js та BSON Decimal128
    validation/              # спільні DTO field-декоратори
  infrastructure/
    database/                # підключення, індекси, references, transactions
    storage/                 # S3 presigned URLs та перевірка об’єктів
  modules/
    <feature>/
      <feature>.module.ts
      <feature>.controller.ts
      <feature>.service.ts
      <feature>.repository.ts
      dto/                   # create/update, query, response DTO
      schemas/               # Mongoose-моделі
      workflows/             # багатокрокові команди, де потрібні
```

Усі попередні TypeScript-заготовки реалізовані й підключені до модулів. `health` залишається окремим статусним модулем. Додаткових CQRS, event bus або мікросервісів немає.

NestJS: [модулі](https://docs.nestjs.com/modules), [MongoDB](https://docs.nestjs.com/techniques/mongodb). У вихідному концептуальному документі запропоновано PostgreSQL; реалізація зберігає погоджений вибір MongoDB.

## Відповідальність

Контролер визначає маршрут, DTO, Swagger та доступ. Сервіс перевіряє правила фічі. Workflow координує критичну операцію. Конкретний repository володіє Mongoose-моделлю; спільний `ResourceRepository` містить тільки повторювану механіку списків, читання та запису, без бізнес-переходів.

DTO не є схемами бази. Є окремі request, query та response DTO; `whitelist` + `forbidNonWhitelisted` відхиляють сторонні поля. PATCH використовує PartialType з валідацією null: null не очищає обов’язкові поля.

Для перехресних перевірок посилань використовується `ReferenceService`; оновлення й координація — через імпортовані модулі та їхні провайдери. Reporting і workflow переходу замовлення читають зареєстровані моделі через connection; вони не отримують їх через глобальний бізнес-модуль. Циклів DI та `forwardRef()` немає.

## Зберігання

- ObjectId зберігається як `_id`, у HTTP — `id: string`.
- Date UTC у persistence, ISO 8601 у HTTP; timestamps генерує сервер.
- Decimal128 у persistence, десяткові рядки у HTTP; розрахунки виконуються Decimal.js із ROUND_HALF_UP. Гроші у запитах мають до двох десяткових знаків, кількості — до чотирьох.
- Рядки кошторисів, складських рухів, склад каталожних позицій і media портфоліо — обмежені вкладені масиви. Максимум 200 елементів.
- Кімнати, версії замірів/кошторисів, історія етапів/членства, платежі й робочі записи — окремі документи.
- Унікальні номери/коди/email; compound unique для версій, warehouse/material, активного членства й незакритих змін. Один accepted estimate на order та один order на lead захищені partial unique індексами.
- Індекси ініціалізуються до приймання запитів. Телефон клієнта не unique. Історичні документи не видаляються каскадно.

## Транзакції та конкуренція

Потрібен replica set або sharded cluster. `TransactionService` використовує ClientSession.withTransaction зі snapshot read concern, majority write concern, повторенням transient errors і бюджетом 20 секунд. Операції всередині однієї транзакції виконуються послідовно. Після відкату документи перечитуються під час retry.

Конвертація lead атомарно створює customer/order й оновлює lead; повтор повертає існуюче замовлення. Автоматичного злиття клієнтів за телефоном немає.

Зміна order.stage та історія — одна транзакція. Перед measured потрібен замір кожної кімнати; перед approved — accepted estimate. Дозволені прямі переходи послідовної воронки та cancelled з незавершених етапів. Етап оплати не змішується з виробничим.

Нові кімнати та зміни кімнат блокуються після approval. Версії замірів незмінні; нову версію можна додати до незакритого замовлення. Parent revision лічильники серіалізують зміни зі змінами стану замовлення; вони не потрапляють у HTTP.

Кошторис зберігає snapshot назви, ціни й планової собівартості. Для каталожного рядка ціна/собівартість обчислюються сервером; manual рядок потребує явних значень. Редагування тільки draft. Accepted estimate не змінюється; наступна версія при прийнятті атомарно supersede попередню. Конкурентне прийняття серіалізується через order; partial unique index захищає від двох accepted.

Post inventory атомарно змінює balance та status документа. Списання використовує умову quantity >= витрата, тому конкурентні запити не роблять залишок від’ємним. Повторний post не списує вдруге. Reverse створює компенсуючий adjustment, проводить його й позначає оригінал reversed; повтор повертає вже створений reversal. Якщо компенсація зробить залишок від’ємним, відкат скасовує всі зміни.

Refund completed не може перевищити суму успішних оплат мінус повернення. Зміни фінансів серіалізуються через order. Completed/failed/cancelled payments незмінні; помилку успішної оплати виправляють refund. Це ручний облік, без провайдера оплати.

## Геометрія та розрахунки

Координати вершин — цілі міліметри; вершини йдуть послідовно по контуру, без повторення першої в кінці. Самоперетин заборонений. Rectangle має 4 прямі кути; L shape — 6 ортогональних вершин; polygon — 3–100 вершин.

Площу, периметр і кількість кутів рахує сервер. **Обране правило усадки — лінійне:** cuttingArea = area × (1 − shrinkagePercent / 100)². Це явне MVP-рішення для неоднозначної формули вихідного документа; його слід підтвердити з виробництвом перед практичним використанням. Production job завжди посилається на конкретний measurementId. Фактичну витрату фіксує complete, а складське списання оформлюється окремим рухом.

Публічний калькулятор працює тільки з активними area/perimeter/quantity позиціями каталогу, не manual. Він не приймає ціну/підсумок із браузера й не видає попередній розрахунок за погоджений кошторис.

## Доступ і файли

Глобальні guards: shared Mongo-backed rate limit → cookie Origin/CSRF → JWT/session → roles. Типово доступ тільки admin; ERP-контролери явно розширюють ролі. Public endpoints позначені явно. Access JWT HS256 типово діє 15 хвилин; issuer/audience/type/sub/sid перевіряються разом зі станом MongoDB-сесії, authVersion, роллю та active-станом. Header Authorization має пріоритет над HttpOnly AccessToken cookie. RefreshToken — випадковий одноразовий opaque токен, у базі лише SHA-256 hash; rotation і replay-revocation виконуються в транзакції. Absolute session TTL типово 30 днів. Logout відкликає сесію й очищує cookies. Password change/deactivation атомарно збільшують authVersion. Auth-сесії та використані refresh credentials мають TTL-індекси, але дійсність перевіряється також явно. Паролі зберігаються як salted scrypt hash і ніколи не серіалізуються.

Публічна реєстрація відсутня. Першого адміністратора можна створити bootstrap environment. Login обмежений 10 запитами/хв/IP; refresh/logout мають окремі ліміти по 60/хв/IP; усі public website API разом — 60/хв/IP. Fixed-window лічильники з TTL спільні для Lambda-інстансів; це не розподілений sliding-window limiter. Request.ip береться від Express без довіри довільному X-Forwarded-For.

S3 опційний. Сервер генерує власний storageKey та presigned PUT на 5 хвилин, зберігає pending metadata, а confirm перевіряє ContentLength/ContentType через HeadObject. Дозволені JPEG, PNG, WebP, PDF до 20 MiB. Download вимагає ready. Public download дозволений тільки для файла, на який посилається опубліковане portfolio. Підписана URL діє до завершення строку навіть після зняття публікації. MIME перевіряється за metadata, сканування вмісту не реалізоване.

## Пагінація та тести

Усі списки повертають items + meta, використовують whitelist полів, стабільний id tie-breaker та обмежений limit. MongoDB-списки рахують total та items одним aggregation/facet. Offset pagination не є незмінним snapshot між різними HTTP-запитами при паралельних змінах даних.

`test/e2e/api.test.cjs` запускає реальну тимчасову MongoDB replica set. Перевіряються HTTP-контракти, захист, відсутність витоку hash, усі списки, конкурентні фінансові/складські операції, rollback, snapshots, публікація й формули. Live Lambda перевірена для статусу та Swagger; S3 та наскрізні бізнес-сценарії в AWS потребують окремої перевірки з налаштованими сервісами.
