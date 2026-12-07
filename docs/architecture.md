# Архітектура StelyaPro API

## Рішення

Модульний моноліт, організований за функціональністю (feature-based). Один NestJS-застосунок, одна MongoDB, два HTTP-споживачі: клієнтський сайт і ERP. Локальний Express та AWS Lambda використовують один `createApp()`.

Основа вимог — [опис моделей та API](../stelyapro-database-rest-api.md). Повне зіставлення моделей із модулями — [module-map.md](module-map.md). Опис є концептуальним: його SQL-типи не копіюємо буквально в Mongoose.

NestJS інкапсулює провайдери в модулях і відкриває залежності через `exports`/`imports`: https://docs.nestjs.com/modules. Інтеграція Mongoose: https://docs.nestjs.com/techniques/mongodb.

## Структура

```text
src/
  main.ts                        # локальний HTTP bootstrap
  lambda.ts                      # Lambda adapter і кеш застосунку
  app.ts                         # спільне створення застосунку
  app.module.ts                  # composition root, підключення модулів
  config/
    swagger.config.ts            # активний Swagger setup
    validation.config.ts         # активний ValidationPipe
  common/
    decorators/                  # current user, roles (заготовки)
    guards/                      # authentication, authorization (заготовки)
    filters/                     # майбутній HTTP error contract
    dto/                         # майбутня спільна пагінація
    types/                       # майбутній контракт грошей
  infrastructure/
    database/
      database.module.ts         # активне опційне підключення MongoDB
      transaction.service.ts     # майбутня робота з ClientSession
    storage/
      storage.service.ts         # майбутній адаптер S3
  modules/
    health/                      # реалізований GET /
    auth/                        # ідентифікація та доступ до ERP
    users/                       # ERP-акаунти
    customers/                   # клієнти
    leads/                       # заявки та конвертація
    orders/                      # замовлення, кімнати, історія, вкладення
    measurements/                # версії замірів і креслень
    catalog/                     # матеріали, роботи, продажні композиції
    estimates/                   # версії кошторисів і знімки рядків
    employees/                   # працівники, бригади, історія членства
    scheduling/                  # календар виїздів
    workforce/                   # зміни й фактичний виробіток
    inventory/                   # склади, рухи, залишки, пороги
    production/                  # виробничі завдання
    payments/                    # платежі, повернення, борг
    content/                     # контент сайту
    media/                       # метадані файлів та доступ до сховища
    calculations/                # попередній серверний розрахунок
    reporting/                   # похідні показники ERP
```

Усередині функціонального модуля:

```text
orders/
  orders.module.ts
  orders.controller.ts
  orders.service.ts
  orders.repository.ts
  dto/orders.dto.ts
  schemas/order.schema.ts
  schemas/room.schema.ts
  schemas/order-stage-history.schema.ts
  schemas/order-attachment.schema.ts
  workflows/transition-order.workflow.ts
  README.md
```

Поки що DTO згруповані в одному файлі-заготовці. Під час реалізації створюємо конкретні `create-order.dto.ts`, `update-order.dto.ts`, `list-orders-query.dto.ts`, `order-response.dto.ts`. Контролери можна розділити за ресурсами в межах модуля, коли вони отримають маршрути. Не створюємо всі CRUD-файли наперед.

## Статус каркаса

`*.module.ts` — реальні NestJS-модулі, підключені до AppModule. Бізнес-модулі порожні: без контролерів, провайдерів та реєстрації схем. Файли з `export {}` — позначені заготовки, а не готові класи. Наявність guard-файлу не означає наявність захисту.

Реалізовані лише bootstrap, Swagger, глобальна валідація, опційне підключення MongoDB та `GET /`. Зберігаються `/docs` і `/docs-json`. Майбутній `/api/v1` зараз не вмикається, щоб не змінювати наявний маршрут. `GET /` — liveness, не readiness бази даних.

## Розподіл відповідальності

- Controller: HTTP, DTO, Swagger, коди відповіді, виклик сервісу. Не виконує запитів до Mongoose.
- DTO: класи з class-validator та Swagger-декораторами; окремі вхідні й вихідні контракти. Schema не замінює DTO.
- Service: бізнес-правила, перевірка дозволених операцій, взаємодія з власним repository.
- Workflow: операція з кількома кроками/модулями (конвертація заявки, погодження, проведення складу). Додаємо Injectable-клас і реєструємо лише з реальною реалізацією.
- Repository: запити Mongoose, індекси в схемах, підтримка переданого ClientSession; не відкриває нову незалежну транзакцію всередині workflow.
- Schema: персистентна модель конкретного модуля; реєстрація через `MongooseModule.forFeature()` у власному модулі.
- Infrastructure: з’єднання, транзакції, S3; не містить бізнес-правил.
- Common: тільки справді спільні HTTP-примітиви. Статуси замовлень, геометрія й складська арифметика залишаються у своїх модулях.

Репозиторії конкретні, без generic BaseRepository та обов’язкових інтерфейсів для кожного класу. CQRS, event bus, мікросервіси та додаткові domain/application/infrastructure шари всередині кожної фічі наразі не потрібні.

## Межі та залежності

Імпортуємо модулі, а не чужі repository/schema напряму. Експортуємо лише потрібні операції сервісу. Власник даних відповідає за інваріанти. Не використовуємо `@Global()` для бізнес-модулів або `forwardRef()` як спосіб приховати цикли.

Напрямки майбутніх залежностей:

- auth → users; користувачі не залежать від auth;
- leads → customers, orders для конвертації; orders зберігає leadId, але не імпортує leads;
- orders → customers; measurements → orders для перевірки кімнати;
- estimates → orders, measurements, catalog;
- scheduling → orders, employees;
- workforce → employees, orders, scheduling, catalog;
- inventory → catalog, orders, employees;
- production → orders, measurements, catalog, inventory;
- payments → orders, estimates;
- content → media; orders → media для вкладень;
- calculations → catalog; публічні leads можуть приймати серверний calculation snapshot;
- reporting → вузькі read-сервіси потрібних модулів; бізнес-модулі не залежать від reporting.

Це план, не додані порожні DI-залежності. Якщо сценарій створює цикл, переносимо координацію в модуль-споживач або окремий workflow, не відкриваємо взаємний доступ до всіх моделей.

## Публічний сайт і ERP

Маршрути з вихідного опису реалізовуватимуться під `/api/v1`. Public-контролери лежать поруч зі своїм бізнес-модулем: content, leads, calculations. Другого дубльованого шару бізнес-логіки для сайту не буде.

ERP CRUD і команди використовують authentication + roles; public-маршрути мають окремі DTO, ліміти та контрольовані поля відповіді. Публічний контент повертає лише опубліковані записи. Декоратор Public і глобальну auth-політику слід додати під час реалізації auth; зараз вони не активні.

Захист, CORS для двох сайтів, rate limiting, єдиний формат помилок, pagination та валідація environment реалізуються окремо з конкретними контрактами. Секрети не зберігаються у коді. Не додаємо фіктивних конфігів JWT/S3 без обраних параметрів.

## Адаптація моделі до MongoDB

Попередній вибір користувача — MongoDB + Mongoose, тому рекомендація PostgreSQL у вихідному документі не змінює стек автоматично.

- Базові `_id`: ObjectId; API згодом віддає `id` як string. Час — Date UTC, timestamps Mongoose. UUID вводимо лише за потреби інтеграції.
- Гроші та дробові кількості: Decimal128 у persistence, десяткові рядки в HTTP. Обчислення мають використовувати погоджену decimal-бібліотеку або цілі мінімальні одиниці, не звичайну арифметику JS float. Бібліотеку та округлення ще не обрано.
- JSONB → типізовані вкладені об’єкти Mongoose. Геометрія: координати в міліметрах; формулу усадки потрібно узгодити.
- Вкладені обмежені масиви: estimate items, stock movement items, catalog material/service compositions, portfolio media references. Окремі SQL join-таблиці для них не створюємо. Ліміти розміру масивів визначаємо до реалізації.
- Окремі документи: кімнати, версії замірів/кошторисів, історія етапів, історія членства бригад, платежі, виїзди, виробничі завдання, робочі записи та вкладення замовлень. Не накопичуємо нескінченну історію в одному order-документі.
- Посилання не дають SQL foreign key: перевірки існування й політики деактивації/видалення реалізує власник сценарію. Історичні записи не видаляються каскадно.
- План індексів: unique order.number, material.sku, catalog-item.code, service.code, user.email (нормалізація); unique orderId+version для estimate, roomId+version для measurement; partial unique leadId в orders за наявності значення; unique warehouseId+materialId для balance/settings. Телефон клієнта не unique. Індекси календаря та фільтрів визначаємо за запитами.
- MongoDB multi-document transactions потребують replica set або sharded cluster. Для локальних транзакцій standalone MongoDB недостатньо. Перед реалізацією перевіряємо обмеження й конфігурацію deployment.

## Критичні бізнес-операції

Конвертація lead має створити/вибрати customer, створити order й оновити lead в одній транзакції. Унікальний leadId і повторюваний результат захищатимуть від дублювання при retry.

Перехід order.stage та запис історії — одна транзакція із перевіркою попереднього стану. Етап замовлення, статус виїзду та стан оплати незалежні.

Кошторис зберігає назви, ціни й собівартість як snapshot. Прийнята версія незмінна; зміни створюють наступну версію. Production job посилається на конкретний measurement, а не останній доступний замір.

Post inventory: перевірка статусу/залишку, конкурентно безпечна зміна balance, фіксація руху в одній транзакції. Reverse створює зворотний рух зі зв’язком з оригіналом. Повторний запит не повинен списувати двічі.

Підсумки оплат та борги обчислюються з прийнятого кошторису й успішних payment/refund. Зміни бригади не переписують минулі роботи. Ставка й сума виробітку зберігаються snapshot.

Reporting виконує агреговані читання; окремих вручну змінюваних dashboard-колекцій немає. Публічний calculator рахує на сервері, результат браузера не є погодженою сумою.

## Розвиток і перевірки

1. Auth/users та контроль доступу до ERP.
2. Catalog + calculations + public leads, customers/orders.
3. Employees/scheduling + rooms/measurements.
4. Estimates та погодження.
5. Inventory/production/workforce.
6. Payments, content/media, reporting — відповідно до продуктового пріоритету.

Unit-тести для правил розміщуємо біля сервісу/workflow (`*.spec.ts`), інтеграційні транзакційні тести — біля repository, HTTP e2e — у `test/e2e/`. Немає порожніх test-файлів або доданого тестового framework: додаємо разом із реальною логікою. Транзакції перевіряємо на replica set; локальний smoke test без MongoDB цього не доводить.
