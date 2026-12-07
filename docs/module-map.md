# Покриття функціональності

Усі вихідні модулі реалізовані, без порожніх TypeScript-заготовок.

| Модуль | Ресурси |
|---|---|
| `catalog` | `material-categories`, `materials`, `services`, `catalog-items` |
| `content` | `solutions`, `portfolio`, `testimonials`, `faq` |
| `customers` | `customers` |
| `employees` | `employees`, `teams`, `team-members` |
| `estimates` | `estimates` |
| `inventory` | `warehouses`, `stock-movements`, `stock-balances`, `warehouse-material-settings` |
| `leads` | `leads` |
| `measurements` | `measurements` |
| `media` | `media` |
| `orders` | `orders`, `rooms`, `order-stage-history`, `order-attachments` |
| `payments` | `payments` |
| `production` | `production-jobs` |
| `scheduling` | `appointments` |
| `users` | `users` |
| `workforce` | `work-shifts`, `work-logs` |
| `auth` | login, me, refresh, logout; auth_sessions, auth_refresh_credentials; cookie/Bearer JWT, roles, CSRF, rate limits |
| `calculations` | попередній серверний розрахунок |
| `reporting` | dashboard, order-financials, debts, low-stock |
| `health` | GET / |

Замість окремих SQL join-таблиць склад каталожних позицій, рядки кошторисів/складу та media портфоліо зберігаються вкладеними документами. Order attachments і team membership залишаються окремими колекціями.

## За межами поточного MVP

Повний payroll (employee-pay-rates, payroll-periods, payroll-entries), рулони/обрізки та інтеграція платіжного провайдера у вихідному документі відкладені. Поточні модулі містять фактичний виробіток, площі складських матеріалів і ручний облік payment/refund; додаткові підсистеми не імітуються.
