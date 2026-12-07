# Покриття функціональності

На основі `stelyapro-database-rest-api.md`. Схеми нижче — лише заготовки, не зареєстровані Mongoose-моделі. Назви схем не зобов’язують створювати окрему колекцію для кожного вкладеного документа.

| Модуль | Відповідальність | Схеми |
|---|---|---|
| `auth` | ERP authentication, roles and access policies | Без власних колекцій |
| `users` | ERP accounts, separate from employees | `user` |
| `customers` | Customer contact information | `customer` |
| `leads` | Website and manual leads | `lead` |
| `orders` | Orders, rooms and stage history | `order`, `room`, `order-stage-history`, `order-attachment` |
| `measurements` | Versioned room drawings and geometry | `room-measurement` |
| `catalog` | Materials, services and sellable compositions | `material`, `material-category`, `service`, `catalog-item` |
| `estimates` | Versioned estimates with frozen price snapshots | `estimate` |
| `employees` | Employees, teams and historical team membership | `employee`, `team`, `team-member` |
| `scheduling` | Measurement and installation visits | `appointment` |
| `workforce` | Work shifts and performed work | `work-shift`, `work-log` |
| `inventory` | Warehouse movements, balances and thresholds | `warehouse`, `stock-movement`, `stock-balance`, `warehouse-material-setting` |
| `production` | Production jobs tied to exact measurement versions | `production-job` |
| `payments` | Recorded customer payments and refunds | `payment` |
| `content` | Published website content and editorial drafts | `ceiling-solution`, `portfolio-project`, `testimonial`, `faq-item` |
| `media` | File metadata and storage access | `media-file` |
| `calculations` | Preliminary public calculator | Без власних колекцій |
| `reporting` | Read-only derived ERP metrics | Без власних колекцій |

`health` містить єдиний реалізований маршрут `GET /`.

## Розширення після MVP

- `workforce`: employee-pay-rate, payroll-period, payroll-entry — додавати після визначення правил зарплати.
- `inventory`: material-roll, roll-remnant — додавати при обліку рулонів і обрізків.
- `payments`: інтеграція провайдера, webhook та ідемпотентність — після вибору провайдера.

Ці розширення зарезервовані відповідальністю модулів, але файли схем для непогоджених моделей поки не створюються.
