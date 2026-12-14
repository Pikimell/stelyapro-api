# StelyaPro — моделі бази даних та REST API

Дата: 7 грудня 2026 року.

> Початкова концепція, а не контракт реалізованого API: нижче використані PostgreSQL, UUID та snake_case. Поточна реалізація використовує MongoDB, ObjectId та camelCase. Актуальна авторизація — HttpOnly AccessToken/RefreshToken cookies, Bearer access JWT, одноразова ротація refresh та серверне відкликання сесій. Дивіться [авторизацію в README](README.md#авторизація-cookies-accesstoken-refreshtoken-та-сесії), [правила API](docs/api.md) та [довідник операцій](docs/reference.md).

## Основа проєкту

Для двох сайтів потрібна спільна база даних: клієнтський сайт створює заявки, а ERP веде їх через замір, кошторис, виробництво та монтаж.

Рекомендована СУБД — PostgreSQL: тут багато зв’язків між замовленнями, матеріалами, працівниками та платежами. Це запропонована модель на основі переглянутих інтерфейсів, а не відтворення внутрішньої структури прототипів.

Джерела:
- Клієнтський сайт: https://gemini.google.com/share/4fcc467ebb2d4c229c0957dfd42618c9
- ERP: https://gemini.google.com/share/8baa60b36f990f83a592f7c59d8714e1

У всіх основних таблицях передбачити `id: UUID`, `created_at`, `updated_at`. Для грошей використовувати `NUMERIC(14,2)`, для кількості та розмірів — `NUMERIC`, без `float`. Для моментів часу рекомендований `timestamptz`.

## 1. Клієнти та заявки

### customers — клієнти

| Поле | Тип | Призначення |
|---|---|---|
| id | UUID | Ідентифікатор |
| type | enum | individual, company |
| name | varchar | Ім’я або назва компанії |
| phone | varchar | Телефон |
| email | varchar, nullable | Email |
| notes | text, nullable | Коментар менеджера |

Телефон не варто робити безумовно унікальним: один номер можуть використовувати члени родини або представники компанії.

### leads — первинні заявки

Сюди потрапляє форма «Замовити безкоштовний замір».

| Поле | Тип | Призначення |
|---|---|---|
| customer_id | FK → customers, nullable | Знайдений або створений клієнт |
| contact_name | varchar | Ім’я з форми |
| contact_phone | varchar | Телефон з форми |
| room_description | text, nullable | Наприклад, 2 кімнати, приблизно 35 м² |
| source | enum | website, phone, referral, manual, other |
| status | enum | new, contacted, qualified, converted, lost |
| assigned_to | FK → users, nullable | Менеджер |
| calculator_snapshot | JSONB, nullable | Параметри попереднього розрахунку |
| lost_reason | text, nullable | Причина відмови |

Параметри онлайн-калькулятора — попередня оцінка. Після заміру вони можуть змінитися.

## 2. Замовлення та приміщення

### orders — замовлення / об’єкти

Одна заявка може перетворитися на замовлення. Одне замовлення може містити кілька кімнат.

| Поле | Тип | Призначення |
|---|---|---|
| number | varchar, unique | Людський номер замовлення |
| customer_id | FK → customers | Замовник |
| lead_id | FK → leads, nullable | Джерело замовлення |
| manager_id | FK → users, nullable | Менеджер |
| stage | enum | Поточний етап |
| city | varchar | Місто |
| street_address | text | Адреса об’єкта |
| apartment | varchar, nullable | Квартира / офіс |
| access_notes | text, nullable | Поверх, доступ, особливості |
| source | enum | Джерело замовлення |
| notes | text, nullable | Внутрішні примітки |
| completed_at | timestamptz, nullable | Завершення |
| cancelled_at | timestamptz, nullable | Скасування |

Етапи: `new → measured → approved → production → installation → completed`. Окремо — `cancelled`. Статус оплати рахується окремо від етапу виконання.

### order_stage_history — історія етапів

Поля: `order_id`, `from_stage`, `to_stage`, `changed_by`, `reason`, `created_at`.

Дозволяє бачити, хто перемістив картку у воронці та коли.

### rooms — приміщення замовлення

| Поле | Тип | Призначення |
|---|---|---|
| order_id | FK → orders | Замовлення |
| name | varchar | Кухня, спальня тощо |
| room_type | enum | living_room, kitchen, bedroom, bathroom, office, other |
| notes | text, nullable | Особливості |
| sort_order | integer | Порядок у замовленні |

### room_measurements — версії замірів і креслень

| Поле | Тип | Призначення |
|---|---|---|
| room_id | FK → rooms | Приміщення |
| version | integer | Номер версії |
| measured_by | FK → employees, nullable | Замірник |
| measured_at | timestamptz | Час заміру |
| shape_type | enum | rectangle, l_shape, polygon |
| geometry | JSONB | Вершини, стіни, діагоналі |
| fixtures | JSONB | Позиції світильників, труб, карнизів |
| area_m2 | numeric | Площа |
| perimeter_m | numeric | Периметр |
| corner_count | integer | Кількість кутів |
| shrinkage_percent | numeric | Налаштування усадки |
| cutting_area_m2 | numeric | Розрахована площа розкрою |

JSONB доречний для геометрії креслення. Зафіксувати єдину одиницю координат, наприклад міліметри.

Показана в прототипі формула «площа мінус 7%» потребує уточнення: усадка за лінійними розмірами та зменшення площі на 7% дають різні результати.

## 3. Матеріали, послуги та ціни

### materials — довідник матеріалів

| Поле | Тип | Призначення |
|---|---|---|
| sku | varchar, unique | Артикул |
| name | varchar | Назва |
| category_id | FK → material_categories | Полотна, профілі, комплектуючі |
| unit | enum | m2, m, pcs |
| manufacturer | varchar, nullable | MSD, Descor тощо |
| attributes | JSONB | Ширина рулону, фактура, колір, діаметр |
| default_purchase_price | numeric | Орієнтовна закупівельна ціна |
| is_active | boolean | Доступність |

`material_categories` — довідник категорій матеріалів; мінімально: `id`, `name`.

### services — роботи

Поля: `code`, `name`, `unit`, `default_sale_price`, `default_labor_cost`, `is_active`.

Приклади: монтаж полотна — м²; монтаж профілю — м; монтаж світильника — шт.; обхід труби — шт.

### catalog_items — позиції, які продаються клієнту

Рівень між матеріалами та кошторисом. Наприклад, «Тіньовий профіль з монтажем» включає матеріал і роботу.

| Поле | Тип | Призначення |
|---|---|---|
| code | varchar, unique | Код |
| name | varchar | Назва для кошторису |
| unit | enum | Одиниця продажу |
| sale_price | numeric | Поточна ціна |
| calculation_basis | enum | area, perimeter, quantity, manual |
| is_active | boolean | Чи можна додавати |

### catalog_item_materials

Поля: `catalog_item_id`, `material_id`, `quantity_per_unit`.

### catalog_item_services

Поля: `catalog_item_id`, `service_id`, `quantity_per_unit`.

Ці зв’язки дають орієнтовну собівартість та потребу в матеріалах для кожної проданої позиції.

## 4. Кошториси

### estimates — версії кошторису

| Поле | Тип | Призначення |
|---|---|---|
| order_id | FK → orders | Замовлення |
| version | integer | Версія |
| status | enum | draft, sent, accepted, rejected, superseded |
| currency | char(3) | UAH |
| subtotal | numeric | Сума до знижки |
| discount_amount | numeric | Знижка |
| total_amount | numeric | Підсумок |
| estimated_cost | numeric | Планова собівартість |
| valid_until | date, nullable | Строк дії |
| accepted_at | timestamptz, nullable | Прийняття |
| created_by | FK → users | Автор |

Унікальна пара: `order_id + version`.

### estimate_items — рядки кошторису

| Поле | Тип | Призначення |
|---|---|---|
| estimate_id | FK → estimates | Кошторис |
| room_id | FK → rooms, nullable | Приміщення |
| catalog_item_id | FK → catalog_items, nullable | Позиція каталогу |
| name | varchar | Зафіксована назва |
| unit | enum | Зафіксована одиниця |
| quantity | numeric | Кількість |
| unit_price | numeric | Ціна на момент розрахунку |
| unit_cost | numeric | Планова собівартість одиниці |
| line_total | numeric | Сума рядка |
| sort_order | integer | Порядок |

Назву, ціну та собівартість копіювати в кошторис: зміна каталогу не повинна змінювати погоджене замовлення. Прийнятий кошторис не редагувати; для змін створювати нову версію.

## 5. Працівники, бригади та календар

### users — доступ до ERP

Поля: `email`, `password_hash` або ідентифікатор зовнішньої авторизації, `display_name`, `role`, `is_active`.

Початкові ролі: `admin`, `manager`, `warehouse`, `measurer`, `installer`.

### employees — працівники

Поля: `user_id` nullable, `name`, `phone`, `position`, `is_active`. Працівник може існувати без облікового запису.

### teams — бригади

Поля: `name`, `leader_id`, `is_active`.

### team_members — склад бригад

Поля: `team_id`, `employee_id`, `joined_at`, `left_at`.

Історія членства потрібна, щоб зміна складу бригади не переписувала минулі роботи.

### appointments — заміри та монтажі

| Поле | Тип | Призначення |
|---|---|---|
| order_id | FK → orders | Об’єкт |
| type | enum | measurement, installation, service |
| starts_at | timestamptz | Початок |
| ends_at | timestamptz | Завершення |
| status | enum | planned, en_route, in_progress, completed, cancelled |
| team_id | FK → teams, nullable | Бригада |
| employee_id | FK → employees, nullable | Наприклад, замірник |
| notes | text, nullable | Коментар |

Етап замовлення і статус конкретного виїзду — різні поля. Замовлення може мати кілька виїздів.

### work_shifts — робочі зміни

Поля: `employee_id`, `started_at`, `ended_at`, `notes`.

### work_logs — виконані роботи

Поля: `employee_id`, `order_id`, `appointment_id`, `service_id`, `quantity`, `performed_at`, `rate_snapshot`, `amount`.

Це фактичний виробіток працівника. Зарплату за м² рахувати за виконаними роботами, а не просто за площею всіх замовлень бригади.

Для повного розрахунку зарплати пізніше додати `employee_pay_rates`, `payroll_periods`, `payroll_entries`.

## 6. Склад

### warehouses — склади

Поля: `name`, `address`, `is_active`.

### stock_movements — складські документи

| Поле | Тип | Призначення |
|---|---|---|
| warehouse_id | FK → warehouses | Склад |
| type | enum | receipt, issue, return, adjustment |
| status | enum | draft, posted, reversed |
| order_id | FK → orders, nullable | Об’єкт |
| team_id | FK → teams, nullable | Отримувач |
| created_by | FK → users | Автор |
| posted_at | timestamptz, nullable | Проведення |
| notes | text, nullable | Пояснення |

### stock_movement_items — матеріали документа

Поля: `stock_movement_id`, `material_id`, `quantity`, `unit_cost`.

### warehouse_material_settings

Поля: `warehouse_id`, `material_id`, `minimum_quantity`.

Джерело попереджень про критичний залишок.

Залишок визначається за проведеними рухами: надходження + повернення − видача ± коригування. Для швидкості можна мати `stock_balances`, яку сервер оновлює в тій самій транзакції.

Проведені документи сторнувати зворотним рухом. Просте видалення руйнує історію складу.

Для MVP достатньо обліку полотна в м². Для реального розкрою рулонів та використання обрізків додати `material_rolls`, `roll_remnants`: загальної площі залишку недостатньо.

## 7. Виробництво

### production_jobs — виробничі завдання

| Поле | Тип | Призначення |
|---|---|---|
| order_id | FK → orders | Замовлення |
| room_measurement_id | FK → room_measurements | Конкретна версія креслення |
| material_id | FK → materials | Полотно |
| status | enum | queued, cutting, welding, ready, cancelled |
| assigned_to | FK → employees, nullable | Виконавець |
| planned_area_m2 | numeric | Планова витрата |
| actual_area_m2 | numeric, nullable | Фактична витрата |
| started_at | timestamptz, nullable | Початок |
| completed_at | timestamptz, nullable | Завершення |
| notes | text, nullable | Примітки |

Посилання на конкретну версію заміру захищає від зміни креслення після передачі в цех.

## 8. Оплата

### payments — платежі клієнтів

| Поле | Тип | Призначення |
|---|---|---|
| order_id | FK → orders | Замовлення |
| type | enum | payment, refund |
| amount | numeric | Сума |
| currency | char(3) | Валюта |
| method | enum | cash, bank_transfer, card, other |
| status | enum | pending, completed, failed, cancelled |
| paid_at | timestamptz, nullable | Час оплати |
| external_reference | varchar, nullable | Ідентифікатор операції |
| notes | text, nullable | Коментар |

«Аванс 50%», «Оплачено 100%» і борг обчислюються з погодженої суми та успішних платежів.

Показану на сайті оплату частинами поки трактувати як розрахунок. Реальна інтеграція з провайдером потребуватиме окремої моделі.

## 9. Контент клієнтського сайту

| Модель | Основні поля |
|---|---|
| ceiling_solutions | slug, title, description, category, starting_price, price_unit, features, is_published, sort_order |
| portfolio_projects | title, room_type, area_m2, total_price, installation_duration, description, is_published |
| testimonials | author_name, rating, text, project_description, reviewed_at, is_published |
| faq_items | question, answer, sort_order, is_published |
| media_files | storage_key, mime_type, size_bytes, original_name |
| portfolio_project_media | project_id, media_file_id, sort_order, is_cover |
| order_attachments | order_id, media_file_id, type, uploaded_by |

Зображення та документи зберігати у файловому сховищі, наприклад S3, а в PostgreSQL — ключі й метадані.

У футері прототипу є заява «Інтегровано зі StelyaPro ERP», але фактичну інтеграцію між прототипами не перевірено. Тестові заявки не надсилалися.

## 10. Основні зв’язки

| Зв’язок | Тип |
|---|---|
| Клієнт → замовлення | 1:N |
| Заявка → замовлення | 1:0..1 для MVP |
| Замовлення → кімнати | 1:N |
| Кімната → версії замірів | 1:N |
| Замовлення → кошториси | 1:N |
| Кошторис → позиції | 1:N |
| Замовлення → виїзди | 1:N |
| Замовлення → платежі | 1:N |
| Замовлення → виробничі завдання | 1:N |
| Бригади ↔ працівники | M:N через team_members |
| Складські документи ↔ матеріали | M:N через рядки документа |

## 11. Архітектура REST API

Для петпроєкту достатньо одного сервера з модулями, без мікросервісів:

`auth`, `customers`, `leads`, `orders`, `estimates`, `catalog`, `inventory`, `scheduling`, `employees`, `production`, `payments`, `content`.

### CRUD-ресурси

```text
/api/v1/customers
/api/v1/leads
/api/v1/orders
/api/v1/orders/:orderId/rooms
/api/v1/rooms/:roomId/measurements
/api/v1/orders/:orderId/estimates
/api/v1/estimates/:estimateId/items
/api/v1/materials
/api/v1/catalog-items
/api/v1/warehouses
/api/v1/stock-movements
/api/v1/appointments
/api/v1/employees
/api/v1/teams
/api/v1/work-shifts
/api/v1/production-jobs
/api/v1/payments
```

CRUD підходить для довідників та чернеток. Для операцій із правилами та побічними змінами потрібні окремі команди:

```http
POST /api/v1/leads/:id/convert
POST /api/v1/orders/:id/transitions
POST /api/v1/estimates/:id/accept
POST /api/v1/stock-movements/:id/post
POST /api/v1/stock-movements/:id/reverse
POST /api/v1/work-shifts/:id/close
POST /api/v1/production-jobs/:id/complete
```

Проведення видачі зі складу повинно в одній транзакції перевірити залишок, записати рух і оновити баланс.

### Публічні маршрути

```http
GET  /api/v1/public/solutions
GET  /api/v1/public/portfolio
GET  /api/v1/public/testimonials
GET  /api/v1/public/faq
POST /api/v1/public/calculations
POST /api/v1/public/leads
```

Сервер сам розраховує ціну за параметрами. Суму з браузера не можна приймати як погоджену вартість.

## 12. Порядок реалізації MVP

1. Клієнт рахує приблизну ціну та залишає заявку.
2. Менеджер створює замовлення й призначає замір.
3. Замірник додає кімнати та розміри.
4. Менеджер формує й погоджує кошторис.
5. Бригада отримує матеріали та виконує монтаж.
6. Менеджер фіксує оплату й завершує замовлення.

Дашборд, маржу, борги й критичні залишки будувати на цих даних як агреговані запити. Окремі таблиці з вручну записаними показниками дашборда не потрібні.

Цей документ — концептуальний опис. Перед SQL-міграціями потрібно деталізувати обмеження, індекси, правила переходів статусів та точні формули розрахунків.
