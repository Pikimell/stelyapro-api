# Повний довідник REST API

> Генерується з `docs/openapi.json` командою `npm run docs:reference`. Не редагуйте вручну. Джерело контрактів — DTO, контролери та спільна конфігурація OpenAPI.

Практичний сценарій: [workflow.md](workflow.md). Пагінація, бізнес-правила та обмеження: [api.md](api.md). Середовище та експлуатація: [operations.md](operations.md).

Ролі нижче зчитані з тих самих metadata, що й guards. Вони описують доступ до ресурсу, без обмеження «лише власні записи». Не всі умови сервісів виражаються JSON Schema: звіряйтеся також із бізнес-правилами.

## Маршрути

### GET /

Access: public.

**Доступ:** публічний.

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [StatusResponse](#schema-statusresponse) | API is running (not a database readiness check). |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/auth/login

Sets HttpOnly AccessToken and RefreshToken cookies. Access token is also returned for Bearer clients; refresh token is cookie-only.

Access: public.

**Доступ:** публічний.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [LoginDto](#schema-logindto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [LoginResponse](#schema-loginresponse) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Invalid login credentials or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | Cookie CSRF/Origin check failed. |
| 429 | [ErrorResponse](#schema-errorresponse) | Rate limit reached. Observe the Retry-After header. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/auth/refresh

Reads RefreshToken cookie even when AccessToken expired. One-use rotation; replay revokes the entire login session. Session lifetime is fixed from login.

Access: valid RefreshToken cookie; current AccessToken is not required.

**Доступ:** RefreshToken cookie; чинний AccessToken не потрібен.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**Тіло:** DTO не оголошений; для команд без параметрів можна надсилати `{}`. Не передавайте службові поля.

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [LoginResponse](#schema-loginresponse) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing, expired, revoked or replayed RefreshToken. Cookies are cleared. |
| 403 | [ErrorResponse](#schema-errorresponse) | Cookie CSRF/Origin check failed. |
| 429 | [ErrorResponse](#schema-errorresponse) | Rate limit reached. Observe the Retry-After header. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/auth/logout

Idempotent. Accepts refresh cookie or a signed access cookie/Bearer token, including an expired access token. Revoked sessions can no longer access ERP routes.

Access: optional refresh/access credentials; logout is idempotent and clears cookies.

**Доступ:** надана сесія або ідемпотентне очищення без credentials.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**Тіло:** DTO не оголошений; для команд без параметрів можна надсилати `{}`. Не передавайте службові поля.

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [LogoutResponse](#schema-logoutresponse) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 403 | [ErrorResponse](#schema-errorresponse) | Cookie CSRF/Origin check failed. |
| 429 | [ErrorResponse](#schema-errorresponse) | Rate limit reached. Observe the Retry-After header. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/auth/me

Allowed roles: admin, manager, warehouse, measurer, installer.

**Доступ:** `admin`, `manager`, `warehouse`, `measurer`, `installer`.

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [CurrentUserResponse](#schema-currentuserresponse) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/users

sortBy: createdAt, updatedAt, displayName, email, role. Filters: isActive. Stable id tie-breaker.

Allowed roles: admin.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |
| `isActive` | query | ні | boolean | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[UserResponseDto](#schema-userresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/users

Allowed roles: admin.

**Доступ:** `admin`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [CreateUserDto](#schema-createuserdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [UserResponseDto](#schema-userresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/users/{id}

Allowed roles: admin.

**Доступ:** `admin`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [UserResponseDto](#schema-userresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### PATCH /api/v1/users/{id}

Allowed roles: admin.

Only explicitly writable DTO fields are accepted. Omit unchanged fields; null is not a clearing operation. State-specific service restrictions also apply.

**Доступ:** `admin`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [UpdateUserDto](#schema-updateuserdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [UserResponseDto](#schema-userresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/customers

sortBy: createdAt, updatedAt, name, phone. Filters: none. Stable id tie-breaker.

Allowed roles: admin, manager.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[CustomerResponseDto](#schema-customerresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/customers

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [CreateCustomerDto](#schema-createcustomerdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [CustomerResponseDto](#schema-customerresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/customers/{id}

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [CustomerResponseDto](#schema-customerresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### PATCH /api/v1/customers/{id}

Allowed roles: admin, manager.

Only explicitly writable DTO fields are accepted. Omit unchanged fields; null is not a clearing operation. State-specific service restrictions also apply.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [UpdateCustomerDto](#schema-updatecustomerdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [CustomerResponseDto](#schema-customerresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/public/leads

Access: public.

**Доступ:** публічний.

**JSON body:** [PublicLeadDto](#schema-publicleaddto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [PublicLeadResponse](#schema-publicleadresponse) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 429 | [ErrorResponse](#schema-errorresponse) | Rate limit reached. Observe the Retry-After header. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/leads/{id}/convert

Allowed roles: admin, manager.

Atomically creates/selects a customer, creates an order and marks the lead converted. A repeat returns the existing order. Lost leads cannot be converted.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [ConvertLeadDto](#schema-convertleaddto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [OrderResponseDto](#schema-orderresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/leads/{id}/status

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [ChangeLeadStatusDto](#schema-changeleadstatusdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [LeadResponseDto](#schema-leadresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/leads

sortBy: createdAt, updatedAt, contactName, status. Filters: status, customerId. Stable id tie-breaker.

Allowed roles: admin, manager.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |
| `customerId` | query | ні | string | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `status` | query | ні | string | enum: `new`, `contacted`, `qualified`, `converted`, `lost` |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[LeadResponseDto](#schema-leadresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/leads

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [CreateLeadDto](#schema-createleaddto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [LeadResponseDto](#schema-leadresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/leads/{id}

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [LeadResponseDto](#schema-leadresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### PATCH /api/v1/leads/{id}

Allowed roles: admin, manager.

Only explicitly writable DTO fields are accepted. Omit unchanged fields; null is not a clearing operation. State-specific service restrictions also apply.

PATCH restrictions: converted leads are immutable. State is changed through the status or convert command, not ordinary PATCH.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [UpdateLeadDto](#schema-updateleaddto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [LeadResponseDto](#schema-leadresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/orders/{orderId}/rooms

Allowed roles: admin, manager.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `orderId` | path | так | string | — |
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |
| `status` | query | ні | string | — |
| `stage` | query | ні | string | — |
| `orderId` | query | ні | string | — |
| `customerId` | query | ні | string | — |
| `employeeId` | query | ні | string | — |
| `teamId` | query | ні | string | — |
| `warehouseId` | query | ні | string | — |
| `materialId` | query | ні | string | — |
| `categoryId` | query | ні | string | — |
| `type` | query | ні | string | — |
| `isActive` | query | ні | boolean | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[RoomResponseDto](#schema-roomresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/orders/{orderId}/rooms

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `orderId` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [CreateRoomDto](#schema-createroomdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [RoomResponseDto](#schema-roomresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/orders/{orderId}/attachments

Allowed roles: admin, manager.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `orderId` | path | так | string | — |
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |
| `status` | query | ні | string | — |
| `stage` | query | ні | string | — |
| `orderId` | query | ні | string | — |
| `customerId` | query | ні | string | — |
| `employeeId` | query | ні | string | — |
| `teamId` | query | ні | string | — |
| `warehouseId` | query | ні | string | — |
| `materialId` | query | ні | string | — |
| `categoryId` | query | ні | string | — |
| `type` | query | ні | string | — |
| `isActive` | query | ні | boolean | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[OrderAttachmentResponseDto](#schema-orderattachmentresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/orders/{orderId}/attachments

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `orderId` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [CreateOrderAttachmentDto](#schema-createorderattachmentdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [OrderAttachmentResponseDto](#schema-orderattachmentresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/orders/{orderId}/stage-history

Allowed roles: admin, manager.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `orderId` | path | так | string | — |
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |
| `status` | query | ні | string | — |
| `stage` | query | ні | string | — |
| `orderId` | query | ні | string | — |
| `customerId` | query | ні | string | — |
| `employeeId` | query | ні | string | — |
| `teamId` | query | ні | string | — |
| `warehouseId` | query | ні | string | — |
| `materialId` | query | ні | string | — |
| `categoryId` | query | ні | string | — |
| `type` | query | ні | string | — |
| `isActive` | query | ні | boolean | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[OrderStageHistoryResponseDto](#schema-orderstagehistoryresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/orders/{id}/transitions

Allowed roles: admin, manager.

Moves the order to the next allowed stage and appends history in one transaction. measured requires a measurement for every room; approved requires an accepted estimate. Completed/cancelled orders are terminal.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [TransitionOrderDto](#schema-transitionorderdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [OrderResponseDto](#schema-orderresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/orders

sortBy: createdAt, updatedAt, number, stage, city. Filters: stage, customerId. Stable id tie-breaker.

Allowed roles: admin, manager.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |
| `customerId` | query | ні | string | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `stage` | query | ні | string | enum: `new`, `measured`, `approved`, `production`, `installation`, `completed`, `cancelled` |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[OrderResponseDto](#schema-orderresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/orders

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [CreateOrderDto](#schema-createorderdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [OrderResponseDto](#schema-orderresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/orders/{id}

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [OrderResponseDto](#schema-orderresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### PATCH /api/v1/orders/{id}

Allowed roles: admin, manager.

Only explicitly writable DTO fields are accepted. Omit unchanged fields; null is not a clearing operation. State-specific service restrictions also apply.

PATCH restrictions: customerId and source are immutable, including resubmitting the same value. Completed/cancelled orders cannot be updated. Address, notes and manager fields use the declared DTO.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [UpdateOrderDto](#schema-updateorderdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [OrderResponseDto](#schema-orderresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/rooms

sortBy: createdAt, updatedAt, name, sortOrder. Filters: orderId. Stable id tie-breaker.

Allowed roles: admin, manager.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |
| `orderId` | query | ні | string | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[RoomResponseDto](#schema-roomresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/rooms/{id}

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [RoomResponseDto](#schema-roomresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### PATCH /api/v1/rooms/{id}

Allowed roles: admin, manager.

Only explicitly writable DTO fields are accepted. Omit unchanged fields; null is not a clearing operation. State-specific service restrictions also apply.

PATCH restrictions: parent order must be new or measured. Rooms are locked after approval.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [UpdateRoomDto](#schema-updateroomdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [RoomResponseDto](#schema-roomresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/order-stage-history

sortBy: createdAt, updatedAt, orderId. Filters: orderId. Stable id tie-breaker.

Allowed roles: admin, manager.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |
| `orderId` | query | ні | string | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[OrderStageHistoryResponseDto](#schema-orderstagehistoryresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/order-stage-history/{id}

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [OrderStageHistoryResponseDto](#schema-orderstagehistoryresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/order-attachments

sortBy: createdAt, updatedAt. Filters: orderId. Stable id tie-breaker.

Allowed roles: admin, manager.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |
| `orderId` | query | ні | string | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[OrderAttachmentResponseDto](#schema-orderattachmentresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/order-attachments/{id}

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [OrderAttachmentResponseDto](#schema-orderattachmentresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### PATCH /api/v1/order-attachments/{id}

Allowed roles: admin, manager.

Only explicitly writable DTO fields are accepted. Omit unchanged fields; null is not a clearing operation. State-specific service restrictions also apply.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [UpdateOrderAttachmentDto](#schema-updateorderattachmentdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [OrderAttachmentResponseDto](#schema-orderattachmentresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/calculations

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [CalculateDto](#schema-calculatedto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [CalculationResponse](#schema-calculationresponse) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/public/calculations

Access: public.

**Доступ:** публічний.

**JSON body:** [CalculateDto](#schema-calculatedto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [CalculationResponse](#schema-calculationresponse) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 429 | [ErrorResponse](#schema-errorresponse) | Rate limit reached. Observe the Retry-After header. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/material-categories

sortBy: createdAt, updatedAt, name. Filters: none. Stable id tie-breaker.

Allowed roles: admin, manager.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[MaterialCategoryResponseDto](#schema-materialcategoryresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/material-categories

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [CreateMaterialCategoryDto](#schema-creatematerialcategorydto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [MaterialCategoryResponseDto](#schema-materialcategoryresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/material-categories/{id}

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [MaterialCategoryResponseDto](#schema-materialcategoryresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### PATCH /api/v1/material-categories/{id}

Allowed roles: admin, manager.

Only explicitly writable DTO fields are accepted. Omit unchanged fields; null is not a clearing operation. State-specific service restrictions also apply.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [UpdateMaterialCategoryDto](#schema-updatematerialcategorydto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [MaterialCategoryResponseDto](#schema-materialcategoryresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/materials

sortBy: createdAt, updatedAt, name, sku, defaultPurchasePrice. Filters: categoryId, isActive. Stable id tie-breaker.

Allowed roles: admin, manager, warehouse.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`, `warehouse`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |
| `categoryId` | query | ні | string | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `isActive` | query | ні | boolean | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[MaterialResponseDto](#schema-materialresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/materials

Allowed roles: admin, manager, warehouse.

**Доступ:** `admin`, `manager`, `warehouse`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [CreateMaterialDto](#schema-creatematerialdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [MaterialResponseDto](#schema-materialresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/materials/{id}

Allowed roles: admin, manager, warehouse.

**Доступ:** `admin`, `manager`, `warehouse`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [MaterialResponseDto](#schema-materialresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### PATCH /api/v1/materials/{id}

Allowed roles: admin, manager, warehouse.

Only explicitly writable DTO fields are accepted. Omit unchanged fields; null is not a clearing operation. State-specific service restrictions also apply.

**Доступ:** `admin`, `manager`, `warehouse`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [UpdateMaterialDto](#schema-updatematerialdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [MaterialResponseDto](#schema-materialresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/services

sortBy: createdAt, updatedAt, name, code, defaultSalePrice. Filters: isActive. Stable id tie-breaker.

Allowed roles: admin, manager.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |
| `isActive` | query | ні | boolean | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[ServiceResponseDto](#schema-serviceresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/services

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [CreateServiceDto](#schema-createservicedto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [ServiceResponseDto](#schema-serviceresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/services/{id}

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [ServiceResponseDto](#schema-serviceresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### PATCH /api/v1/services/{id}

Allowed roles: admin, manager.

Only explicitly writable DTO fields are accepted. Omit unchanged fields; null is not a clearing operation. State-specific service restrictions also apply.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [UpdateServiceDto](#schema-updateservicedto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [ServiceResponseDto](#schema-serviceresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/catalog-items

sortBy: createdAt, updatedAt, name, code, salePrice. Filters: isActive. Stable id tie-breaker.

Allowed roles: admin, manager.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |
| `isActive` | query | ні | boolean | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[CatalogItemResponseDto](#schema-catalogitemresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/catalog-items

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [CreateCatalogItemDto](#schema-createcatalogitemdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [CatalogItemResponseDto](#schema-catalogitemresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/catalog-items/{id}

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [CatalogItemResponseDto](#schema-catalogitemresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### PATCH /api/v1/catalog-items/{id}

Allowed roles: admin, manager.

Only explicitly writable DTO fields are accepted. Omit unchanged fields; null is not a clearing operation. State-specific service restrictions also apply.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [UpdateCatalogItemDto](#schema-updatecatalogitemdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [CatalogItemResponseDto](#schema-catalogitemresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/measurements

Allowed roles: admin, manager, measurer.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`, `measurer`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[RoomMeasurementResponseDto](#schema-roommeasurementresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/measurements/{id}

Allowed roles: admin, manager, measurer.

**Доступ:** `admin`, `manager`, `measurer`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [RoomMeasurementResponseDto](#schema-roommeasurementresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/rooms/{roomId}/measurements

Allowed roles: admin, manager, measurer.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`, `measurer`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `roomId` | path | так | string | — |
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |
| `status` | query | ні | string | — |
| `stage` | query | ні | string | — |
| `orderId` | query | ні | string | — |
| `customerId` | query | ні | string | — |
| `employeeId` | query | ні | string | — |
| `teamId` | query | ні | string | — |
| `warehouseId` | query | ні | string | — |
| `materialId` | query | ні | string | — |
| `categoryId` | query | ні | string | — |
| `type` | query | ні | string | — |
| `isActive` | query | ні | boolean | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[RoomMeasurementResponseDto](#schema-roommeasurementresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/rooms/{roomId}/measurements

Allowed roles: admin, manager, measurer.

**Доступ:** `admin`, `manager`, `measurer`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `roomId` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [CreateRoomMeasurementDto](#schema-createroommeasurementdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [RoomMeasurementResponseDto](#schema-roommeasurementresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/estimates

Allowed roles: admin, manager.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |
| `orderId` | query | ні | string | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `status` | query | ні | string | enum: `draft`, `sent`, `accepted`, `rejected`, `superseded` |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[EstimateResponseDto](#schema-estimateresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/estimates/{id}

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [EstimateResponseDto](#schema-estimateresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### PATCH /api/v1/estimates/{id}

Allowed roles: admin, manager.

Only explicitly writable DTO fields are accepted. Omit unchanged fields; null is not a clearing operation. State-specific service restrictions also apply.

PATCH restrictions: draft only; discount must not exceed subtotal. Currency is immutable. validUntil is an expiry timestamp. Item changes use dedicated item routes.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [UpdateEstimateDto](#schema-updateestimatedto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [EstimateResponseDto](#schema-estimateresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/orders/{orderId}/estimates

Allowed roles: admin, manager.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `orderId` | path | так | string | — |
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |
| `status` | query | ні | string | — |
| `stage` | query | ні | string | — |
| `orderId` | query | ні | string | — |
| `customerId` | query | ні | string | — |
| `employeeId` | query | ні | string | — |
| `teamId` | query | ні | string | — |
| `warehouseId` | query | ні | string | — |
| `materialId` | query | ні | string | — |
| `categoryId` | query | ні | string | — |
| `type` | query | ні | string | — |
| `isActive` | query | ні | boolean | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[EstimateResponseDto](#schema-estimateresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/orders/{orderId}/estimates

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `orderId` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [CreateEstimateDto](#schema-createestimatedto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [EstimateResponseDto](#schema-estimateresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/estimates/{id}/accept

Allowed roles: admin, manager.

Accepts a non-empty draft/sent estimate. Supersedes the previous accepted version atomically. Accepted versions are immutable; a repeated accept of the same accepted version returns it.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**Тіло:** DTO не оголошений; для команд без параметрів можна надсилати `{}`. Не передавайте службові поля.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [EstimateResponseDto](#schema-estimateresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/estimates/{id}/status

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [EstimateStatusDto](#schema-estimatestatusdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [EstimateResponseDto](#schema-estimateresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/estimates/{id}/items

Allowed roles: admin, manager.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |
| `status` | query | ні | string | — |
| `stage` | query | ні | string | — |
| `orderId` | query | ні | string | — |
| `customerId` | query | ні | string | — |
| `employeeId` | query | ні | string | — |
| `teamId` | query | ні | string | — |
| `warehouseId` | query | ні | string | — |
| `materialId` | query | ні | string | — |
| `categoryId` | query | ні | string | — |
| `type` | query | ні | string | — |
| `isActive` | query | ні | boolean | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[EstimateItemResponseDto](#schema-estimateitemresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/estimates/{id}/items

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [EstimateItemDto](#schema-estimateitemdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [EstimateResponseDto](#schema-estimateresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### PATCH /api/v1/estimates/{id}/items/{itemId}

Allowed roles: admin, manager.

Replaces the entire draft estimate item, not a partial merge. Send all required inputs again. Catalog items take a new server-side price/cost snapshot. Returns the entire recalculated estimate.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `itemId` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [EstimateItemDto](#schema-estimateitemdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [EstimateResponseDto](#schema-estimateresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### DELETE /api/v1/estimates/{id}/items/{itemId}

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `itemId` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**Тіло:** DTO не оголошений; для команд без параметрів можна надсилати `{}`. Не передавайте службові поля.

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [EstimateResponseDto](#schema-estimateresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/teams/{teamId}/members

Allowed roles: admin, manager.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `teamId` | path | так | string | — |
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |
| `status` | query | ні | string | — |
| `stage` | query | ні | string | — |
| `orderId` | query | ні | string | — |
| `customerId` | query | ні | string | — |
| `employeeId` | query | ні | string | — |
| `teamId` | query | ні | string | — |
| `warehouseId` | query | ні | string | — |
| `materialId` | query | ні | string | — |
| `categoryId` | query | ні | string | — |
| `type` | query | ні | string | — |
| `isActive` | query | ні | boolean | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[TeamMemberResponseDto](#schema-teammemberresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/teams/{teamId}/members

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `teamId` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [CreateTeamMemberDto](#schema-createteammemberdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [TeamMemberResponseDto](#schema-teammemberresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/employees

sortBy: createdAt, updatedAt, name, position. Filters: isActive. Stable id tie-breaker.

Allowed roles: admin, manager.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |
| `isActive` | query | ні | boolean | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[EmployeeResponseDto](#schema-employeeresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/employees

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [CreateEmployeeDto](#schema-createemployeedto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [EmployeeResponseDto](#schema-employeeresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/employees/{id}

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [EmployeeResponseDto](#schema-employeeresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### PATCH /api/v1/employees/{id}

Allowed roles: admin, manager.

Only explicitly writable DTO fields are accepted. Omit unchanged fields; null is not a clearing operation. State-specific service restrictions also apply.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [UpdateEmployeeDto](#schema-updateemployeedto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [EmployeeResponseDto](#schema-employeeresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/teams

sortBy: createdAt, updatedAt, name. Filters: isActive. Stable id tie-breaker.

Allowed roles: admin, manager.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |
| `isActive` | query | ні | boolean | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[TeamResponseDto](#schema-teamresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/teams

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [CreateTeamDto](#schema-createteamdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [TeamResponseDto](#schema-teamresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/teams/{id}

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [TeamResponseDto](#schema-teamresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### PATCH /api/v1/teams/{id}

Allowed roles: admin, manager.

Only explicitly writable DTO fields are accepted. Omit unchanged fields; null is not a clearing operation. State-specific service restrictions also apply.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [UpdateTeamDto](#schema-updateteamdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [TeamResponseDto](#schema-teamresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/team-members

sortBy: createdAt, updatedAt, joinedAt. Filters: teamId, employeeId. Stable id tie-breaker.

Allowed roles: admin, manager.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |
| `teamId` | query | ні | string | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `employeeId` | query | ні | string | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[TeamMemberResponseDto](#schema-teammemberresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/team-members/{id}

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [TeamMemberResponseDto](#schema-teammemberresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/team-members/{id}/leave

Allowed roles: admin, manager.

Closes team membership without deleting its history. leftAt must be on or after joinedAt.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [LeaveTeamDto](#schema-leaveteamdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [TeamMemberResponseDto](#schema-teammemberresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/appointments

sortBy: createdAt, updatedAt, startsAt, endsAt, status. Filters: orderId, employeeId, teamId, status, type. Stable id tie-breaker.

Allowed roles: admin, manager, measurer, installer.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`, `measurer`, `installer`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |
| `orderId` | query | ні | string | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `type` | query | ні | string | enum: `measurement`, `installation`, `service` |
| `status` | query | ні | string | enum: `planned`, `en_route`, `in_progress`, `completed`, `cancelled` |
| `teamId` | query | ні | string | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `employeeId` | query | ні | string | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[AppointmentResponseDto](#schema-appointmentresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/appointments

Allowed roles: admin, manager, measurer, installer.

**Доступ:** `admin`, `manager`, `measurer`, `installer`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [CreateAppointmentDto](#schema-createappointmentdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [AppointmentResponseDto](#schema-appointmentresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/appointments/{id}

Allowed roles: admin, manager, measurer, installer.

**Доступ:** `admin`, `manager`, `measurer`, `installer`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [AppointmentResponseDto](#schema-appointmentresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### PATCH /api/v1/appointments/{id}

Allowed roles: admin, manager, measurer, installer.

Only explicitly writable DTO fields are accepted. Omit unchanged fields; null is not a clearing operation. State-specific service restrictions also apply.

**Доступ:** `admin`, `manager`, `measurer`, `installer`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [UpdateAppointmentDto](#schema-updateappointmentdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [AppointmentResponseDto](#schema-appointmentresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/work-shifts/{id}/close

Allowed roles: admin, manager.

Closes an open work shift. endedAt must be on or after startedAt. An already closed shift cannot be closed again.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [CloseWorkShiftDto](#schema-closeworkshiftdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [WorkShiftResponseDto](#schema-workshiftresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/work-shifts

sortBy: createdAt, updatedAt, startedAt, endedAt. Filters: employeeId. Stable id tie-breaker.

Allowed roles: admin, manager.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |
| `employeeId` | query | ні | string | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[WorkShiftResponseDto](#schema-workshiftresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/work-shifts

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [CreateWorkShiftDto](#schema-createworkshiftdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [WorkShiftResponseDto](#schema-workshiftresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/work-shifts/{id}

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [WorkShiftResponseDto](#schema-workshiftresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/work-logs

sortBy: createdAt, updatedAt, performedAt, amount. Filters: orderId, employeeId. Stable id tie-breaker.

Allowed roles: admin, manager.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |
| `employeeId` | query | ні | string | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `orderId` | query | ні | string | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[WorkLogResponseDto](#schema-worklogresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/work-logs

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [CreateWorkLogDto](#schema-createworklogdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [WorkLogResponseDto](#schema-worklogresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/work-logs/{id}

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [WorkLogResponseDto](#schema-worklogresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/warehouses

sortBy: createdAt, updatedAt, name. Filters: isActive. Stable id tie-breaker.

Allowed roles: admin, manager, warehouse.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`, `warehouse`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |
| `isActive` | query | ні | boolean | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[WarehouseResponseDto](#schema-warehouseresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/warehouses

Allowed roles: admin, manager, warehouse.

**Доступ:** `admin`, `manager`, `warehouse`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [CreateWarehouseDto](#schema-createwarehousedto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [WarehouseResponseDto](#schema-warehouseresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/warehouses/{id}

Allowed roles: admin, manager, warehouse.

**Доступ:** `admin`, `manager`, `warehouse`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [WarehouseResponseDto](#schema-warehouseresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### PATCH /api/v1/warehouses/{id}

Allowed roles: admin, manager, warehouse.

Only explicitly writable DTO fields are accepted. Omit unchanged fields; null is not a clearing operation. State-specific service restrictions also apply.

**Доступ:** `admin`, `manager`, `warehouse`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [UpdateWarehouseDto](#schema-updatewarehousedto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [WarehouseResponseDto](#schema-warehouseresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/stock-movements/{id}/post

Allowed roles: admin, manager, warehouse.

Posts a draft stock movement and updates balances atomically. Rejects insufficient stock. A repeat does not apply the movement twice.

**Доступ:** `admin`, `manager`, `warehouse`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**Тіло:** DTO не оголошений; для команд без параметрів можна надсилати `{}`. Не передавайте службові поля.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [StockMovementResponseDto](#schema-stockmovementresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/stock-movements/{id}/reverse

Allowed roles: admin, manager, warehouse.

Creates and posts a compensating adjustment, then marks the original movement reversed. A repeat returns the same reversal. All writes roll back if compensation would make stock negative.

**Доступ:** `admin`, `manager`, `warehouse`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**Тіло:** DTO не оголошений; для команд без параметрів можна надсилати `{}`. Не передавайте службові поля.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [StockMovementResponseDto](#schema-stockmovementresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/stock-movements

sortBy: createdAt, updatedAt, postedAt, status. Filters: warehouseId, orderId, teamId, status, type. Stable id tie-breaker.

Allowed roles: admin, manager, warehouse.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`, `warehouse`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |
| `warehouseId` | query | ні | string | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `type` | query | ні | string | enum: `receipt`, `issue`, `return`, `adjustment` |
| `status` | query | ні | string | enum: `draft`, `posted`, `reversed` |
| `orderId` | query | ні | string | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `teamId` | query | ні | string | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[StockMovementResponseDto](#schema-stockmovementresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/stock-movements

Allowed roles: admin, manager, warehouse.

**Доступ:** `admin`, `manager`, `warehouse`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [CreateStockMovementDto](#schema-createstockmovementdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [StockMovementResponseDto](#schema-stockmovementresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/stock-movements/{id}

Allowed roles: admin, manager, warehouse.

**Доступ:** `admin`, `manager`, `warehouse`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [StockMovementResponseDto](#schema-stockmovementresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### PATCH /api/v1/stock-movements/{id}

Allowed roles: admin, manager, warehouse.

Only explicitly writable DTO fields are accepted. Omit unchanged fields; null is not a clearing operation. State-specific service restrictions also apply.

PATCH restrictions: draft only. Posted documents require a compensating reverse, not editing.

**Доступ:** `admin`, `manager`, `warehouse`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [UpdateStockMovementDto](#schema-updatestockmovementdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [StockMovementResponseDto](#schema-stockmovementresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/stock-balances

sortBy: createdAt, updatedAt, quantity. Filters: warehouseId, materialId. Stable id tie-breaker.

Allowed roles: admin, manager, warehouse.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`, `warehouse`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |
| `warehouseId` | query | ні | string | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `materialId` | query | ні | string | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[StockBalanceResponseDto](#schema-stockbalanceresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/stock-balances/{id}

Allowed roles: admin, manager, warehouse.

**Доступ:** `admin`, `manager`, `warehouse`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [StockBalanceResponseDto](#schema-stockbalanceresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/warehouse-material-settings

sortBy: createdAt, updatedAt, minimumQuantity. Filters: warehouseId, materialId. Stable id tie-breaker.

Allowed roles: admin, manager, warehouse.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`, `warehouse`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |
| `warehouseId` | query | ні | string | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `materialId` | query | ні | string | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[WarehouseMaterialSettingResponseDto](#schema-warehousematerialsettingresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/warehouse-material-settings

Allowed roles: admin, manager, warehouse.

**Доступ:** `admin`, `manager`, `warehouse`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [CreateWarehouseMaterialSettingDto](#schema-createwarehousematerialsettingdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [WarehouseMaterialSettingResponseDto](#schema-warehousematerialsettingresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/warehouse-material-settings/{id}

Allowed roles: admin, manager, warehouse.

**Доступ:** `admin`, `manager`, `warehouse`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [WarehouseMaterialSettingResponseDto](#schema-warehousematerialsettingresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### PATCH /api/v1/warehouse-material-settings/{id}

Allowed roles: admin, manager, warehouse.

Only explicitly writable DTO fields are accepted. Omit unchanged fields; null is not a clearing operation. State-specific service restrictions also apply.

PATCH restrictions: warehouseId and materialId are immutable. Change minimumQuantity or create another pair.

**Доступ:** `admin`, `manager`, `warehouse`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [UpdateWarehouseMaterialSettingDto](#schema-updatewarehousematerialsettingdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [WarehouseMaterialSettingResponseDto](#schema-warehousematerialsettingresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/production-jobs/{id}/complete

Allowed roles: admin, manager, warehouse.

Completes a cutting/welding production job and records actualAreaM2. Warehouse consumption is recorded separately with an issue movement.

**Доступ:** `admin`, `manager`, `warehouse`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [CompleteProductionJobDto](#schema-completeproductionjobdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [ProductionJobResponseDto](#schema-productionjobresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/production-jobs/{id}/status

Allowed roles: admin, manager, warehouse.

**Доступ:** `admin`, `manager`, `warehouse`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [ProductionStatusDto](#schema-productionstatusdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [ProductionJobResponseDto](#schema-productionjobresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/production-jobs

sortBy: createdAt, updatedAt, status, plannedAreaM2, startedAt. Filters: orderId, status, materialId. Stable id tie-breaker.

Allowed roles: admin, manager, warehouse.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`, `warehouse`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |
| `orderId` | query | ні | string | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `materialId` | query | ні | string | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `status` | query | ні | string | enum: `queued`, `cutting`, `welding`, `ready`, `cancelled` |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[ProductionJobResponseDto](#schema-productionjobresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/production-jobs

Allowed roles: admin, manager, warehouse.

**Доступ:** `admin`, `manager`, `warehouse`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [CreateProductionJobDto](#schema-createproductionjobdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [ProductionJobResponseDto](#schema-productionjobresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/production-jobs/{id}

Allowed roles: admin, manager, warehouse.

**Доступ:** `admin`, `manager`, `warehouse`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [ProductionJobResponseDto](#schema-productionjobresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### PATCH /api/v1/production-jobs/{id}

Allowed roles: admin, manager, warehouse.

Only explicitly writable DTO fields are accepted. Omit unchanged fields; null is not a clearing operation. State-specific service restrictions also apply.

PATCH restrictions: orderId, roomMeasurementId, materialId and plannedAreaM2 are immutable. Only assignment/notes may be updated before ready/cancelled. Create another job to change its specification.

**Доступ:** `admin`, `manager`, `warehouse`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [UpdateProductionJobDto](#schema-updateproductionjobdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [ProductionJobResponseDto](#schema-productionjobresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/orders/{orderId}/payments

Allowed roles: admin, manager.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `orderId` | path | так | string | — |
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |
| `status` | query | ні | string | — |
| `stage` | query | ні | string | — |
| `orderId` | query | ні | string | — |
| `customerId` | query | ні | string | — |
| `employeeId` | query | ні | string | — |
| `teamId` | query | ні | string | — |
| `warehouseId` | query | ні | string | — |
| `materialId` | query | ні | string | — |
| `categoryId` | query | ні | string | — |
| `type` | query | ні | string | — |
| `isActive` | query | ні | boolean | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[PaymentResponseDto](#schema-paymentresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/orders/{orderId}/payment-balance

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `orderId` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [PaymentBalanceResponse](#schema-paymentbalanceresponse) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/payments/{id}/status

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [PaymentStatusDto](#schema-paymentstatusdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [PaymentResponseDto](#schema-paymentresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/payments

sortBy: createdAt, updatedAt, amount, paidAt, status. Filters: orderId, status, type. Stable id tie-breaker.

Allowed roles: admin, manager.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |
| `orderId` | query | ні | string | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `type` | query | ні | string | enum: `payment`, `refund` |
| `status` | query | ні | string | enum: `pending`, `completed`, `failed`, `cancelled` |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[PaymentResponseDto](#schema-paymentresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/payments

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [CreatePaymentDto](#schema-createpaymentdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [PaymentResponseDto](#schema-paymentresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/payments/{id}

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [PaymentResponseDto](#schema-paymentresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/public/solutions

Published only. sortBy: createdAt, updatedAt, title, sortOrder, startingPrice.

Access: public.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** публічний.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[CeilingSolutionResponseDto](#schema-ceilingsolutionresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 429 | [ErrorResponse](#schema-errorresponse) | Rate limit reached. Observe the Retry-After header. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/public/portfolio

Published only. sortBy: createdAt, updatedAt, title, areaM2, totalPrice.

Access: public.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** публічний.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[PortfolioProjectResponseDto](#schema-portfolioprojectresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 429 | [ErrorResponse](#schema-errorresponse) | Rate limit reached. Observe the Retry-After header. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/public/testimonials

Published only. sortBy: createdAt, updatedAt, rating, reviewedAt.

Access: public.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** публічний.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[TestimonialResponseDto](#schema-testimonialresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 429 | [ErrorResponse](#schema-errorresponse) | Rate limit reached. Observe the Retry-After header. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/public/faq

Published only. sortBy: createdAt, updatedAt, sortOrder, question.

Access: public.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** публічний.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[FaqItemResponseDto](#schema-faqitemresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 429 | [ErrorResponse](#schema-errorresponse) | Rate limit reached. Observe the Retry-After header. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/solutions

sortBy: createdAt, updatedAt, title, sortOrder, startingPrice. Filters: none. Stable id tie-breaker.

Allowed roles: admin, manager.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[CeilingSolutionResponseDto](#schema-ceilingsolutionresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/solutions

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [CreateCeilingSolutionDto](#schema-createceilingsolutiondto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [CeilingSolutionResponseDto](#schema-ceilingsolutionresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/solutions/{id}

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [CeilingSolutionResponseDto](#schema-ceilingsolutionresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### PATCH /api/v1/solutions/{id}

Allowed roles: admin, manager.

Only explicitly writable DTO fields are accepted. Omit unchanged fields; null is not a clearing operation. State-specific service restrictions also apply.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [UpdateCeilingSolutionDto](#schema-updateceilingsolutiondto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [CeilingSolutionResponseDto](#schema-ceilingsolutionresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/portfolio

sortBy: createdAt, updatedAt, title, areaM2, totalPrice. Filters: none. Stable id tie-breaker.

Allowed roles: admin, manager.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[PortfolioProjectResponseDto](#schema-portfolioprojectresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/portfolio

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [CreatePortfolioProjectDto](#schema-createportfolioprojectdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [PortfolioProjectResponseDto](#schema-portfolioprojectresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/portfolio/{id}

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [PortfolioProjectResponseDto](#schema-portfolioprojectresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### PATCH /api/v1/portfolio/{id}

Allowed roles: admin, manager.

Only explicitly writable DTO fields are accepted. Omit unchanged fields; null is not a clearing operation. State-specific service restrictions also apply.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [UpdatePortfolioProjectDto](#schema-updateportfolioprojectdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [PortfolioProjectResponseDto](#schema-portfolioprojectresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/testimonials

sortBy: createdAt, updatedAt, rating, reviewedAt. Filters: none. Stable id tie-breaker.

Allowed roles: admin, manager.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[TestimonialResponseDto](#schema-testimonialresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/testimonials

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [CreateTestimonialDto](#schema-createtestimonialdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [TestimonialResponseDto](#schema-testimonialresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/testimonials/{id}

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [TestimonialResponseDto](#schema-testimonialresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### PATCH /api/v1/testimonials/{id}

Allowed roles: admin, manager.

Only explicitly writable DTO fields are accepted. Omit unchanged fields; null is not a clearing operation. State-specific service restrictions also apply.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [UpdateTestimonialDto](#schema-updatetestimonialdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [TestimonialResponseDto](#schema-testimonialresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/faq

sortBy: createdAt, updatedAt, sortOrder, question. Filters: none. Stable id tie-breaker.

Allowed roles: admin, manager.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[FaqItemResponseDto](#schema-faqitemresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### POST /api/v1/faq

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [CreateFaqItemDto](#schema-createfaqitemdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [FaqItemResponseDto](#schema-faqitemresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/faq/{id}

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [FaqItemResponseDto](#schema-faqitemresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### PATCH /api/v1/faq/{id}

Allowed roles: admin, manager.

Only explicitly writable DTO fields are accepted. Omit unchanged fields; null is not a clearing operation. State-specific service restrictions also apply.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [UpdateFaqItemDto](#schema-updatefaqitemdto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [FaqItemResponseDto](#schema-faqitemresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/public/media/{id}/download

Access: public.

Returns a signed S3 URL valid for 300 seconds; the object must be ready. Public download additionally requires a reference from published portfolio content.

**Доступ:** публічний.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [SignedUrlResponse](#schema-signedurlresponse) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 429 | [ErrorResponse](#schema-errorresponse) | Rate limit reached. Observe the Retry-After header. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |
| 503 | [ErrorResponse](#schema-errorresponse) | S3 not configured or object metadata unavailable. |

### POST /api/v1/media/{id}/confirm

Allowed roles: admin, manager, warehouse, measurer, installer.

Reads object metadata from S3 and verifies declared ContentLength and ContentType. Marks the file ready. Requires an existing configured S3 bucket.

**Доступ:** `admin`, `manager`, `warehouse`, `measurer`, `installer`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**Тіло:** DTO не оголошений; для команд без параметрів можна надсилати `{}`. Не передавайте службові поля.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [MediaFileResponseDto](#schema-mediafileresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |
| 503 | [ErrorResponse](#schema-errorresponse) | S3 not configured or object metadata unavailable. |

### GET /api/v1/media/{id}/download

Allowed roles: admin, manager, warehouse, measurer, installer.

Returns a signed S3 URL valid for 300 seconds; the object must be ready. Public download additionally requires a reference from published portfolio content.

**Доступ:** `admin`, `manager`, `warehouse`, `measurer`, `installer`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [SignedUrlResponse](#schema-signedurlresponse) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |
| 503 | [ErrorResponse](#schema-errorresponse) | S3 not configured or object metadata unavailable. |

### GET /api/v1/media

sortBy: createdAt, updatedAt, originalName, sizeBytes. Filters: status. Stable id tie-breaker.

Allowed roles: admin, manager, warehouse, measurer, installer.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`, `warehouse`, `measurer`, `installer`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |
| `status` | query | ні | string | enum: `pending`, `ready` |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[MediaFileResponseDto](#schema-mediafileresponsedto)&gt;. | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |
| 503 | [ErrorResponse](#schema-errorresponse) | S3 not configured or object metadata unavailable. |

### POST /api/v1/media

Allowed roles: admin, manager, warehouse, measurer, installer.

**Доступ:** `admin`, `manager`, `warehouse`, `measurer`, `installer`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `X-CSRF-Protection` | header | ні | string | enum: `1`; Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential. |

**JSON body:** [CreateMediaFileDto](#schema-createmediafiledto). Обов’язкове.

| HTTP | Відповідь | Значення |
|---|---|---|
| 201 | [UploadResponse](#schema-uploadresponse) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 409 | [ErrorResponse](#schema-errorresponse) | Unique constraint or resource state conflict. Reload before retrying. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |
| 503 | [ErrorResponse](#schema-errorresponse) | S3 not configured or object metadata unavailable. |

### GET /api/v1/media/{id}

Allowed roles: admin, manager, warehouse, measurer, installer.

**Доступ:** `admin`, `manager`, `warehouse`, `measurer`, `installer`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `id` | path | так | string | — |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [MediaFileResponseDto](#schema-mediafileresponsedto) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 404 | [ErrorResponse](#schema-errorresponse) | Referenced resource not found (some reference validation failures return 400). |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |
| 503 | [ErrorResponse](#schema-errorresponse) | S3 not configured or object metadata unavailable. |

### GET /api/v1/reports/dashboard

Allowed roles: admin, manager.

**Доступ:** `admin`, `manager`.

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | [DashboardResponse](#schema-dashboardresponse) | Successful response. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/reports/order-financials

sortBy: createdAt, updatedAt, number, acceptedTotal, paidAmount, debtAmount, plannedMarginAmount. Margin is planned, based on the accepted estimate.

Allowed roles: admin, manager.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[OrderFinancialResponse](#schema-orderfinancialresponse)&gt;. | Paginated financial report; margin is planned. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/reports/debts

Same sorting as order-financials; only orders with positive debt.

Allowed roles: admin, manager.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[OrderFinancialResponse](#schema-orderfinancialresponse)&gt;. | Paginated financial report; margin is planned. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

### GET /api/v1/reports/low-stock

sortBy: createdAt, updatedAt, quantity, minimumQuantity, materialName. Includes configured materials with zero stock.

Allowed roles: admin, manager, warehouse.

Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.

**Доступ:** `admin`, `manager`, `warehouse`.

| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |
|---|---|---|---|---|
| `page` | query | ні | integer | minimum: `1`; maximum: `10000`; default: `1` |
| `limit` | query | ні | integer | minimum: `1`; maximum: `100`; default: `20` |
| `sortBy` | query | ні | string | maxLength: `64`; default: `"createdAt"`; Allowed fields are listed in each resource GET operation. |
| `sortOrder` | query | ні | string | enum: `asc`, `desc`; default: `"desc"` |
| `search` | query | ні | string | maxLength: `100`; Literal case-insensitive text search on the resource search fields. |

| HTTP | Відповідь | Значення |
|---|---|---|
| 200 | Сторінка: `{ items, meta }`; items — array&lt;[LowStockResponse](#schema-lowstockresponse)&gt;. | Paginated quantities below configured thresholds. |
| 400 | [ErrorResponse](#schema-errorresponse) | Invalid DTO, unsupported query or business rule violation. |
| 401 | [ErrorResponse](#schema-errorresponse) | Missing/invalid/expired token or inactive account. |
| 403 | [ErrorResponse](#schema-errorresponse) | The active user role is not allowed. |
| 500 | [ErrorResponse](#schema-errorresponse) | Unexpected server error. Check current state before retrying writes. |

## Схеми DTO та відповідей

«Обов’язкове» стосується конкретного DTO у цьому довіднику. Update DTO часткові; null не є способом очистити поле. Default у таблиці відображається тільки там, де його явно містить OpenAPI; persistence defaults пояснено в [workflow.md](workflow.md) та коді схем.

<a id="schema-appointmentresponsedto"></a>
### AppointmentResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `createdAt` | string (date-time) | так | — |
| `updatedAt` | string (date-time) | так | — |
| `orderId` | string | так | — |
| `type` | string | так | enum: `measurement`, `installation`, `service` |
| `startsAt` | string (date-time) | так | — |
| `endsAt` | string (date-time) | так | — |
| `status` | string | так | enum: `planned`, `en_route`, `in_progress`, `completed`, `cancelled` |
| `teamId` | string | ні | — |
| `employeeId` | string | ні | — |
| `notes` | string | ні | — |

<a id="schema-calculatedto"></a>
### CalculateDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `items` | array&lt;[CalculationItemDto](#schema-calculationitemdto)&gt; | так | minItems: `1`; maxItems: `100` |

<a id="schema-calculationitemdto"></a>
### CalculationItemDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `catalogItemId` | string | так | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `areaM2` | string | ні | pattern: `"^[0-9]{1,10}([.][0-9]{1,4})?$"`; example: `"20.5000"`; Non-negative decimal string; up to 10 integer and 4 fraction digits. |
| `perimeterM` | string | ні | pattern: `"^[0-9]{1,10}([.][0-9]{1,4})?$"`; example: `"20.5000"`; Non-negative decimal string; up to 10 integer and 4 fraction digits. |
| `quantity` | string | ні | pattern: `"^[0-9]{1,10}([.][0-9]{1,4})?$"`; example: `"20.5000"`; Non-negative decimal string; up to 10 integer and 4 fraction digits. |

<a id="schema-calculationlineresponse"></a>
### CalculationLineResponse

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `catalogItemId` | string | так | — |
| `name` | string | так | — |
| `unit` | string | так | enum: `m2`, `m`, `pcs` |
| `quantity` | string | так | example: `"1250.50"`; Exact decimal string |
| `unitPrice` | string | так | example: `"1250.50"`; Exact decimal string |
| `lineTotal` | string | так | example: `"1250.50"`; Exact decimal string |

<a id="schema-calculationresponse"></a>
### CalculationResponse

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `currency` | string | так | enum: `UAH` |
| `items` | array&lt;[CalculationLineResponse](#schema-calculationlineresponse)&gt; | так | — |
| `totalAmount` | string | так | example: `"1250.50"`; Exact decimal string |
| `preliminary` | boolean | так | example: `true` |
| `calculatedAt` | string (date-time) | так | — |

<a id="schema-catalogitemresponsedto"></a>
### CatalogItemResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `createdAt` | string (date-time) | так | — |
| `updatedAt` | string (date-time) | так | — |
| `code` | string | так | — |
| `name` | string | так | — |
| `unit` | string | так | enum: `m2`, `m`, `pcs` |
| `salePrice` | string | так | Exact decimal string |
| `calculationBasis` | string | так | enum: `area`, `perimeter`, `quantity`, `manual` |
| `isActive` | boolean | так | — |
| `materials` | array&lt;[MaterialComponentResponseDto](#schema-materialcomponentresponsedto)&gt; | так | — |
| `services` | array&lt;[ServiceComponentResponseDto](#schema-servicecomponentresponsedto)&gt; | так | — |

<a id="schema-ceilingsolutionresponsedto"></a>
### CeilingSolutionResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `createdAt` | string (date-time) | так | — |
| `updatedAt` | string (date-time) | так | — |
| `slug` | string | так | — |
| `title` | string | так | — |
| `description` | string | так | — |
| `category` | string | так | — |
| `startingPrice` | string | так | Exact decimal string |
| `priceUnit` | string | так | enum: `m2`, `m`, `pcs` |
| `features` | array&lt;string&gt; | ні | — |
| `isPublished` | boolean | так | — |
| `sortOrder` | number | так | — |

<a id="schema-changeleadstatusdto"></a>
### ChangeLeadStatusDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `status` | string | так | enum: `new`, `contacted`, `qualified`, `lost` |
| `lostReason` | string | ні | minLength: `1`; maxLength: `2000` |

<a id="schema-closeworkshiftdto"></a>
### CloseWorkShiftDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `endedAt` | string | так | example: `"2026-12-07T09:00:00.000Z"`; Strict ISO 8601 date. Use an explicit UTC offset for moments in time; date-only values are also accepted by the validator. |

<a id="schema-completeproductionjobdto"></a>
### CompleteProductionJobDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `actualAreaM2` | string | так | pattern: `"^[0-9]{1,10}([.][0-9]{1,4})?$"`; example: `"20.5000"`; Non-negative decimal string; up to 10 integer and 4 fraction digits. |

<a id="schema-convertleaddto"></a>
### ConvertLeadDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `customerId` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `city` | string | так | minLength: `1`; maxLength: `2000` |
| `streetAddress` | string | так | minLength: `1`; maxLength: `2000` |
| `apartment` | string | ні | minLength: `1`; maxLength: `2000` |

<a id="schema-createappointmentdto"></a>
### CreateAppointmentDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `orderId` | string | так | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `type` | string | так | enum: `measurement`, `installation`, `service` |
| `startsAt` | string | так | example: `"2026-12-07T09:00:00.000Z"`; Strict ISO 8601 date. Use an explicit UTC offset for moments in time; date-only values are also accepted by the validator. |
| `endsAt` | string | так | example: `"2026-12-07T09:00:00.000Z"`; Strict ISO 8601 date. Use an explicit UTC offset for moments in time; date-only values are also accepted by the validator. |
| `status` | string | ні | enum: `planned`, `en_route`, `in_progress`, `completed`, `cancelled` |
| `teamId` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `employeeId` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `notes` | string | ні | minLength: `1`; maxLength: `2000` |

<a id="schema-createcatalogitemdto"></a>
### CreateCatalogItemDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `code` | string | так | minLength: `1`; maxLength: `2000` |
| `name` | string | так | minLength: `1`; maxLength: `2000` |
| `unit` | string | так | enum: `m2`, `m`, `pcs` |
| `salePrice` | string | так | pattern: `"^[0-9]{1,12}([.][0-9]{1,2})?$"`; example: `"1250.50"`; Non-negative monetary string; up to 12 integer and 2 fraction digits. JSON numbers are not accepted. |
| `calculationBasis` | string | так | enum: `area`, `perimeter`, `quantity`, `manual` |
| `isActive` | boolean | ні | — |
| `materials` | array&lt;[MaterialComponentDto](#schema-materialcomponentdto)&gt; | ні | maxItems: `200` |
| `services` | array&lt;[ServiceComponentDto](#schema-servicecomponentdto)&gt; | ні | maxItems: `200` |

<a id="schema-createceilingsolutiondto"></a>
### CreateCeilingSolutionDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `slug` | string | так | minLength: `1`; maxLength: `2000` |
| `title` | string | так | minLength: `1`; maxLength: `2000` |
| `description` | string | так | minLength: `1`; maxLength: `2000` |
| `category` | string | так | minLength: `1`; maxLength: `2000` |
| `startingPrice` | string | так | pattern: `"^[0-9]{1,12}([.][0-9]{1,2})?$"`; example: `"1250.50"`; Non-negative monetary string; up to 12 integer and 2 fraction digits. JSON numbers are not accepted. |
| `priceUnit` | string | так | enum: `m2`, `m`, `pcs` |
| `features` | array&lt;string&gt; | ні | maxItems: `200` |
| `isPublished` | boolean | ні | — |
| `sortOrder` | integer | ні | minimum: `0`; maximum: `1000000` |

<a id="schema-createcustomerdto"></a>
### CreateCustomerDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `type` | string | ні | enum: `individual`, `company` |
| `name` | string | так | minLength: `1`; maxLength: `2000` |
| `phone` | string | так | minLength: `1`; maxLength: `40` |
| `email` | string (email) | ні | maxLength: `254`; example: `"manager@example.com"`; Email is trimmed and normalized to lowercase. |
| `notes` | string | ні | minLength: `1`; maxLength: `2000` |

<a id="schema-createemployeedto"></a>
### CreateEmployeeDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `userId` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `name` | string | так | minLength: `1`; maxLength: `2000` |
| `phone` | string | так | minLength: `1`; maxLength: `40` |
| `position` | string | так | minLength: `1`; maxLength: `2000` |
| `isActive` | boolean | ні | — |

<a id="schema-createestimatedto"></a>
### CreateEstimateDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `currency` | string | ні | enum: `UAH` |
| `discountAmount` | string | ні | pattern: `"^[0-9]{1,12}([.][0-9]{1,2})?$"`; example: `"1250.50"`; Non-negative monetary string; up to 12 integer and 2 fraction digits. JSON numbers are not accepted. |
| `validUntil` | string | ні | example: `"2026-12-07T09:00:00.000Z"`; Strict ISO 8601 date. Use an explicit UTC offset for moments in time; date-only values are also accepted by the validator. |

<a id="schema-createfaqitemdto"></a>
### CreateFaqItemDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `question` | string | так | minLength: `1`; maxLength: `2000` |
| `answer` | string | так | minLength: `1`; maxLength: `2000` |
| `sortOrder` | integer | ні | minimum: `0`; maximum: `1000000` |
| `isPublished` | boolean | ні | — |

<a id="schema-createleaddto"></a>
### CreateLeadDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `customerId` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `contactName` | string | так | minLength: `1`; maxLength: `2000` |
| `contactPhone` | string | так | minLength: `1`; maxLength: `40` |
| `roomDescription` | string | ні | minLength: `1`; maxLength: `2000` |
| `source` | string | ні | enum: `website`, `phone`, `referral`, `manual`, `other` |
| `assignedTo` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `lostReason` | string | ні | minLength: `1`; maxLength: `2000` |

<a id="schema-creatematerialcategorydto"></a>
### CreateMaterialCategoryDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `name` | string | так | minLength: `1`; maxLength: `2000` |

<a id="schema-creatematerialdto"></a>
### CreateMaterialDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `sku` | string | так | minLength: `1`; maxLength: `2000` |
| `name` | string | так | minLength: `1`; maxLength: `2000` |
| `categoryId` | string | так | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `unit` | string | так | enum: `m2`, `m`, `pcs` |
| `manufacturer` | string | ні | minLength: `1`; maxLength: `2000` |
| `attributes` | object | ні | — |
| `defaultPurchasePrice` | string | ні | pattern: `"^[0-9]{1,12}([.][0-9]{1,2})?$"`; example: `"1250.50"`; Non-negative monetary string; up to 12 integer and 2 fraction digits. JSON numbers are not accepted. |
| `isActive` | boolean | ні | — |

<a id="schema-createmediafiledto"></a>
### CreateMediaFileDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `mimeType` | string | так | minLength: `1`; maxLength: `2000` |
| `sizeBytes` | integer | так | minimum: `1`; maximum: `20971520` |
| `originalName` | string | так | minLength: `1`; maxLength: `2000` |

<a id="schema-createorderattachmentdto"></a>
### CreateOrderAttachmentDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `mediaFileId` | string | так | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `type` | string | ні | enum: `photo`, `drawing`, `document`, `other` |

<a id="schema-createorderdto"></a>
### CreateOrderDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `customerId` | string | так | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `managerId` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `city` | string | так | minLength: `1`; maxLength: `2000` |
| `streetAddress` | string | так | minLength: `1`; maxLength: `2000` |
| `apartment` | string | ні | minLength: `1`; maxLength: `2000` |
| `accessNotes` | string | ні | minLength: `1`; maxLength: `2000` |
| `source` | string | ні | enum: `website`, `phone`, `referral`, `manual`, `other` |
| `notes` | string | ні | minLength: `1`; maxLength: `2000` |

<a id="schema-createpaymentdto"></a>
### CreatePaymentDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `orderId` | string | так | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `type` | string | ні | enum: `payment`, `refund` |
| `amount` | string | так | pattern: `"^[0-9]{1,12}([.][0-9]{1,2})?$"`; example: `"1250.50"`; Non-negative monetary string; up to 12 integer and 2 fraction digits. JSON numbers are not accepted. |
| `currency` | string | ні | enum: `UAH` |
| `method` | string | так | enum: `cash`, `bank_transfer`, `card`, `other` |
| `status` | string | ні | enum: `pending`, `completed`, `failed`, `cancelled` |
| `paidAt` | string | ні | example: `"2026-12-07T09:00:00.000Z"`; Strict ISO 8601 date. Use an explicit UTC offset for moments in time; date-only values are also accepted by the validator. |
| `externalReference` | string | ні | minLength: `1`; maxLength: `2000` |
| `notes` | string | ні | minLength: `1`; maxLength: `2000` |

<a id="schema-createportfolioprojectdto"></a>
### CreatePortfolioProjectDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `title` | string | так | minLength: `1`; maxLength: `2000` |
| `roomType` | string | так | enum: `living_room`, `kitchen`, `bedroom`, `bathroom`, `office`, `other` |
| `areaM2` | string | так | pattern: `"^[0-9]{1,10}([.][0-9]{1,4})?$"`; example: `"20.5000"`; Non-negative decimal string; up to 10 integer and 4 fraction digits. |
| `totalPrice` | string | так | pattern: `"^[0-9]{1,12}([.][0-9]{1,2})?$"`; example: `"1250.50"`; Non-negative monetary string; up to 12 integer and 2 fraction digits. JSON numbers are not accepted. |
| `installationDuration` | string | так | minLength: `1`; maxLength: `2000` |
| `description` | string | так | minLength: `1`; maxLength: `2000` |
| `isPublished` | boolean | ні | — |
| `media` | array&lt;[PortfolioMediaDto](#schema-portfoliomediadto)&gt; | ні | maxItems: `200` |

<a id="schema-createproductionjobdto"></a>
### CreateProductionJobDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `orderId` | string | так | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `roomMeasurementId` | string | так | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `materialId` | string | так | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `assignedTo` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `plannedAreaM2` | string | так | pattern: `"^[0-9]{1,10}([.][0-9]{1,4})?$"`; example: `"20.5000"`; Non-negative decimal string; up to 10 integer and 4 fraction digits. |
| `notes` | string | ні | minLength: `1`; maxLength: `2000` |

<a id="schema-createroomdto"></a>
### CreateRoomDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `name` | string | так | minLength: `1`; maxLength: `2000` |
| `roomType` | string | ні | enum: `living_room`, `kitchen`, `bedroom`, `bathroom`, `office`, `other` |
| `notes` | string | ні | minLength: `1`; maxLength: `2000` |
| `sortOrder` | integer | ні | minimum: `0`; maximum: `1000000` |

<a id="schema-createroommeasurementdto"></a>
### CreateRoomMeasurementDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `measuredBy` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `measuredAt` | string | так | example: `"2026-12-07T09:00:00.000Z"`; Strict ISO 8601 date. Use an explicit UTC offset for moments in time; date-only values are also accepted by the validator. |
| `shapeType` | string | так | enum: `rectangle`, `l_shape`, `polygon` |
| `geometry` | [GeometryDto](#schema-geometrydto) | так | — |
| `fixtures` | object | ні | — |
| `shrinkagePercent` | string | ні | pattern: `"^[0-9]{1,10}([.][0-9]{1,4})?$"`; example: `"20.5000"`; Non-negative decimal string; up to 10 integer and 4 fraction digits. |

<a id="schema-createservicedto"></a>
### CreateServiceDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `code` | string | так | minLength: `1`; maxLength: `2000` |
| `name` | string | так | minLength: `1`; maxLength: `2000` |
| `unit` | string | так | enum: `m2`, `m`, `pcs` |
| `defaultSalePrice` | string | ні | pattern: `"^[0-9]{1,12}([.][0-9]{1,2})?$"`; example: `"1250.50"`; Non-negative monetary string; up to 12 integer and 2 fraction digits. JSON numbers are not accepted. |
| `defaultLaborCost` | string | ні | pattern: `"^[0-9]{1,12}([.][0-9]{1,2})?$"`; example: `"1250.50"`; Non-negative monetary string; up to 12 integer and 2 fraction digits. JSON numbers are not accepted. |
| `isActive` | boolean | ні | — |

<a id="schema-createstockmovementdto"></a>
### CreateStockMovementDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `warehouseId` | string | так | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `type` | string | так | enum: `receipt`, `issue`, `return`, `adjustment` |
| `orderId` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `teamId` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `notes` | string | ні | minLength: `1`; maxLength: `2000` |
| `items` | array&lt;[StockItemDto](#schema-stockitemdto)&gt; | так | minItems: `1`; maxItems: `200` |

<a id="schema-createteamdto"></a>
### CreateTeamDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `name` | string | так | minLength: `1`; maxLength: `2000` |
| `leaderId` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `isActive` | boolean | ні | — |

<a id="schema-createteammemberdto"></a>
### CreateTeamMemberDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `employeeId` | string | так | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `joinedAt` | string | так | example: `"2026-12-07T09:00:00.000Z"`; Strict ISO 8601 date. Use an explicit UTC offset for moments in time; date-only values are also accepted by the validator. |

<a id="schema-createtestimonialdto"></a>
### CreateTestimonialDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `authorName` | string | так | minLength: `1`; maxLength: `2000` |
| `rating` | integer | так | minimum: `1`; maximum: `5` |
| `text` | string | так | minLength: `1`; maxLength: `2000` |
| `projectDescription` | string | ні | minLength: `1`; maxLength: `2000` |
| `reviewedAt` | string | так | example: `"2026-12-07T09:00:00.000Z"`; Strict ISO 8601 date. Use an explicit UTC offset for moments in time; date-only values are also accepted by the validator. |
| `isPublished` | boolean | ні | — |

<a id="schema-createuserdto"></a>
### CreateUserDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `email` | string (email) | так | maxLength: `254`; example: `"manager@example.com"`; Email is trimmed and normalized to lowercase. |
| `displayName` | string | так | minLength: `1`; maxLength: `120` |
| `role` | string | так | enum: `admin`, `manager`, `warehouse`, `measurer`, `installer` |
| `isActive` | boolean | ні | — |
| `password` | string | так | minLength: `12`; maxLength: `128` |

<a id="schema-createwarehousedto"></a>
### CreateWarehouseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `name` | string | так | minLength: `1`; maxLength: `2000` |
| `address` | string | ні | minLength: `1`; maxLength: `2000` |
| `isActive` | boolean | ні | — |

<a id="schema-createwarehousematerialsettingdto"></a>
### CreateWarehouseMaterialSettingDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `warehouseId` | string | так | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `materialId` | string | так | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `minimumQuantity` | string | ні | pattern: `"^[0-9]{1,10}([.][0-9]{1,4})?$"`; example: `"20.5000"`; Non-negative decimal string; up to 10 integer and 4 fraction digits. |

<a id="schema-createworklogdto"></a>
### CreateWorkLogDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `employeeId` | string | так | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `orderId` | string | так | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `appointmentId` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `serviceId` | string | так | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `quantity` | string | так | pattern: `"^[0-9]{1,10}([.][0-9]{1,4})?$"`; example: `"20.5000"`; Non-negative decimal string; up to 10 integer and 4 fraction digits. |
| `performedAt` | string | так | example: `"2026-12-07T09:00:00.000Z"`; Strict ISO 8601 date. Use an explicit UTC offset for moments in time; date-only values are also accepted by the validator. |

<a id="schema-createworkshiftdto"></a>
### CreateWorkShiftDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `employeeId` | string | так | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `startedAt` | string | так | example: `"2026-12-07T09:00:00.000Z"`; Strict ISO 8601 date. Use an explicit UTC offset for moments in time; date-only values are also accepted by the validator. |
| `notes` | string | ні | minLength: `1`; maxLength: `2000` |

<a id="schema-currentuserresponse"></a>
### CurrentUserResponse

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `role` | string | так | enum: `admin`, `manager`, `warehouse`, `measurer`, `installer` |
| `email` | string (email) | так | — |

<a id="schema-customerresponsedto"></a>
### CustomerResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `createdAt` | string (date-time) | так | — |
| `updatedAt` | string (date-time) | так | — |
| `type` | string | так | enum: `individual`, `company` |
| `name` | string | так | — |
| `phone` | string | так | — |
| `email` | string | ні | — |
| `notes` | string | ні | — |

<a id="schema-dashboardresponse"></a>
### DashboardResponse

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `currency` | string | так | enum: `UAH` |
| `stages` | array&lt;object&gt; | так | — |
| `newLeads` | integer | так | — |
| `upcomingAppointments` | integer | так | — |
| `totals` | object | так | — |

<a id="schema-employeeresponsedto"></a>
### EmployeeResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `createdAt` | string (date-time) | так | — |
| `updatedAt` | string (date-time) | так | — |
| `userId` | string | ні | — |
| `name` | string | так | — |
| `phone` | string | так | — |
| `position` | string | так | — |
| `isActive` | boolean | так | — |

<a id="schema-errorresponse"></a>
### ErrorResponse

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `statusCode` | integer | так | — |
| `message` | string або array&lt;string&gt; | так | — |

<a id="schema-estimateitemdto"></a>
### EstimateItemDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `roomId` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `catalogItemId` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `name` | string | ні | minLength: `1`; maxLength: `2000` |
| `unit` | string | ні | enum: `m2`, `m`, `pcs` |
| `quantity` | string | так | pattern: `"^[0-9]{1,10}([.][0-9]{1,4})?$"`; example: `"20.5000"`; Non-negative decimal string; up to 10 integer and 4 fraction digits. |
| `unitPrice` | string | ні | pattern: `"^[0-9]{1,12}([.][0-9]{1,2})?$"`; example: `"1250.50"`; Non-negative monetary string; up to 12 integer and 2 fraction digits. JSON numbers are not accepted. |
| `unitCost` | string | ні | pattern: `"^[0-9]{1,12}([.][0-9]{1,2})?$"`; example: `"1250.50"`; Non-negative monetary string; up to 12 integer and 2 fraction digits. JSON numbers are not accepted. |
| `sortOrder` | integer | ні | minimum: `0`; maximum: `1000000` |

<a id="schema-estimateitemresponsedto"></a>
### EstimateItemResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `roomId` | string | ні | — |
| `catalogItemId` | string | ні | — |
| `name` | string | так | — |
| `unit` | string | так | — |
| `quantity` | string | так | Exact decimal string |
| `unitPrice` | string | так | Exact decimal string |
| `unitCost` | string | так | Exact decimal string |
| `lineTotal` | string | так | Exact decimal string |
| `sortOrder` | number | так | — |

<a id="schema-estimateresponsedto"></a>
### EstimateResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `createdAt` | string (date-time) | так | — |
| `updatedAt` | string (date-time) | так | — |
| `orderId` | string | так | — |
| `version` | number | так | — |
| `status` | string | так | enum: `draft`, `sent`, `accepted`, `rejected`, `superseded` |
| `currency` | string | так | enum: `UAH` |
| `subtotal` | string | так | Exact decimal string |
| `discountAmount` | string | так | Exact decimal string |
| `totalAmount` | string | так | Exact decimal string |
| `estimatedCost` | string | так | Exact decimal string |
| `validUntil` | string (date-time) | ні | — |
| `acceptedAt` | string (date-time) | ні | — |
| `createdBy` | string | так | — |
| `items` | array&lt;[EstimateItemResponseDto](#schema-estimateitemresponsedto)&gt; | так | — |

<a id="schema-estimatestatusdto"></a>
### EstimateStatusDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `status` | string | так | enum: `sent`, `rejected` |

<a id="schema-faqitemresponsedto"></a>
### FaqItemResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `createdAt` | string (date-time) | так | — |
| `updatedAt` | string (date-time) | так | — |
| `question` | string | так | — |
| `answer` | string | так | — |
| `sortOrder` | number | так | — |
| `isPublished` | boolean | так | — |

<a id="schema-geometrydto"></a>
### GeometryDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `vertices` | array&lt;[PointDto](#schema-pointdto)&gt; | так | minItems: `3`; maxItems: `100` |

<a id="schema-leadresponsedto"></a>
### LeadResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `createdAt` | string (date-time) | так | — |
| `updatedAt` | string (date-time) | так | — |
| `customerId` | string | ні | — |
| `contactName` | string | так | — |
| `contactPhone` | string | так | — |
| `roomDescription` | string | ні | — |
| `source` | string | так | enum: `website`, `phone`, `referral`, `manual`, `other` |
| `status` | string | так | enum: `new`, `contacted`, `qualified`, `converted`, `lost` |
| `assignedTo` | string | ні | — |
| `calculatorSnapshot` | object | ні | — |
| `lostReason` | string | ні | — |

<a id="schema-leaveteamdto"></a>
### LeaveTeamDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `leftAt` | string | так | example: `"2026-12-07T09:00:00.000Z"`; Strict ISO 8601 date. Use an explicit UTC offset for moments in time; date-only values are also accepted by the validator. |

<a id="schema-logindto"></a>
### LoginDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `email` | string (email) | так | maxLength: `254`; example: `"manager@example.com"`; Email is trimmed and normalized to lowercase. |
| `password` | string | так | minLength: `1`; maxLength: `128` |

<a id="schema-loginresponse"></a>
### LoginResponse

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `accessToken` | string | так | — |
| `tokenType` | string | так | enum: `Bearer` |
| `expiresIn` | integer | так | example: `900` |
| `refreshExpiresIn` | integer | так | example: `2592000` |

<a id="schema-logoutresponse"></a>
### LogoutResponse

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `message` | string | так | example: `"Logged out"` |

<a id="schema-lowstockresponse"></a>
### LowStockResponse

Композиція: [WarehouseMaterialSettingResponseDto](#schema-warehousematerialsettingresponsedto) + object.

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `quantity` | string | ні | example: `"1250.50"`; Exact decimal string |
| `materialName` | string | ні | — |

<a id="schema-materialcategoryresponsedto"></a>
### MaterialCategoryResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `createdAt` | string (date-time) | так | — |
| `updatedAt` | string (date-time) | так | — |
| `name` | string | так | — |

<a id="schema-materialcomponentdto"></a>
### MaterialComponentDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `materialId` | string | так | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `quantityPerUnit` | string | так | pattern: `"^[0-9]{1,10}([.][0-9]{1,4})?$"`; example: `"20.5000"`; Non-negative decimal string; up to 10 integer and 4 fraction digits. |

<a id="schema-materialcomponentresponsedto"></a>
### MaterialComponentResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `materialId` | string | так | — |
| `quantityPerUnit` | string | так | Exact decimal string |

<a id="schema-materialresponsedto"></a>
### MaterialResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `createdAt` | string (date-time) | так | — |
| `updatedAt` | string (date-time) | так | — |
| `sku` | string | так | — |
| `name` | string | так | — |
| `categoryId` | string | так | — |
| `unit` | string | так | enum: `m2`, `m`, `pcs` |
| `manufacturer` | string | ні | — |
| `attributes` | object | ні | — |
| `defaultPurchasePrice` | string | так | Exact decimal string |
| `isActive` | boolean | так | — |

<a id="schema-mediafileresponsedto"></a>
### MediaFileResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `createdAt` | string (date-time) | так | — |
| `updatedAt` | string (date-time) | так | — |
| `storageKey` | string | так | — |
| `mimeType` | string | так | — |
| `sizeBytes` | number | так | — |
| `originalName` | string | так | — |
| `uploadedBy` | string | так | — |
| `status` | string | так | enum: `pending`, `ready` |

<a id="schema-orderattachmentresponsedto"></a>
### OrderAttachmentResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `createdAt` | string (date-time) | так | — |
| `updatedAt` | string (date-time) | так | — |
| `orderId` | string | так | — |
| `mediaFileId` | string | так | — |
| `type` | string | так | enum: `photo`, `drawing`, `document`, `other` |
| `uploadedBy` | string | так | — |

<a id="schema-orderfinancialresponse"></a>
### OrderFinancialResponse

Композиція: [OrderResponseDto](#schema-orderresponsedto) + object.

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `acceptedTotal` | string | ні | example: `"1250.50"`; Exact decimal string |
| `estimatedCost` | string | ні | example: `"1250.50"`; Exact decimal string |
| `paidAmount` | string | ні | example: `"1250.50"`; Exact decimal string |
| `debtAmount` | string | ні | example: `"1250.50"`; Exact decimal string |
| `plannedMarginAmount` | string | ні | example: `"1250.50"`; Exact decimal string |

<a id="schema-orderresponsedto"></a>
### OrderResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `createdAt` | string (date-time) | так | — |
| `updatedAt` | string (date-time) | так | — |
| `number` | string | так | — |
| `customerId` | string | так | — |
| `leadId` | string | ні | — |
| `managerId` | string | ні | — |
| `stage` | string | так | enum: `new`, `measured`, `approved`, `production`, `installation`, `completed`, `cancelled` |
| `city` | string | так | — |
| `streetAddress` | string | так | — |
| `apartment` | string | ні | — |
| `accessNotes` | string | ні | — |
| `source` | string | так | enum: `website`, `phone`, `referral`, `manual`, `other` |
| `notes` | string | ні | — |
| `completedAt` | string (date-time) | ні | — |
| `cancelledAt` | string (date-time) | ні | — |

<a id="schema-orderstagehistoryresponsedto"></a>
### OrderStageHistoryResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `createdAt` | string (date-time) | так | — |
| `updatedAt` | string (date-time) | так | — |
| `orderId` | string | так | — |
| `fromStage` | string | так | — |
| `toStage` | string | так | — |
| `changedBy` | string | так | — |
| `reason` | string | ні | — |

<a id="schema-paymentbalanceresponse"></a>
### PaymentBalanceResponse

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `orderId` | string | так | — |
| `currency` | string | так | enum: `UAH` |
| `acceptedTotal` | string | так | example: `"1250.50"`; Exact decimal string |
| `paidAmount` | string | так | example: `"1250.50"`; Exact decimal string |
| `debtAmount` | string | так | example: `"1250.50"`; Exact decimal string |
| `overpaidAmount` | string | так | example: `"1250.50"`; Exact decimal string |
| `hasAcceptedEstimate` | boolean | так | — |

<a id="schema-paymentresponsedto"></a>
### PaymentResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `createdAt` | string (date-time) | так | — |
| `updatedAt` | string (date-time) | так | — |
| `orderId` | string | так | — |
| `type` | string | так | enum: `payment`, `refund` |
| `amount` | string | так | Exact decimal string |
| `currency` | string | так | enum: `UAH` |
| `method` | string | так | enum: `cash`, `bank_transfer`, `card`, `other` |
| `status` | string | так | enum: `pending`, `completed`, `failed`, `cancelled` |
| `paidAt` | string (date-time) | ні | — |
| `externalReference` | string | ні | — |
| `notes` | string | ні | — |

<a id="schema-paymentstatusdto"></a>
### PaymentStatusDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `status` | string | так | enum: `completed`, `failed`, `cancelled` |

<a id="schema-pointdto"></a>
### PointDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `x` | integer | так | minimum: `-1000000`; maximum: `1000000`; Millimetres |
| `y` | integer | так | minimum: `-1000000`; maximum: `1000000`; Millimetres |

<a id="schema-portfoliomediadto"></a>
### PortfolioMediaDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `mediaFileId` | string | так | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `sortOrder` | integer | ні | minimum: `0`; maximum: `1000000` |
| `isCover` | boolean | ні | — |

<a id="schema-portfoliomediaresponsedto"></a>
### PortfolioMediaResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `mediaFileId` | string | так | — |
| `sortOrder` | number | так | — |
| `isCover` | boolean | так | — |

<a id="schema-portfolioprojectresponsedto"></a>
### PortfolioProjectResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `createdAt` | string (date-time) | так | — |
| `updatedAt` | string (date-time) | так | — |
| `title` | string | так | — |
| `roomType` | string | так | enum: `living_room`, `kitchen`, `bedroom`, `bathroom`, `office`, `other` |
| `areaM2` | string | так | Exact decimal string |
| `totalPrice` | string | так | Exact decimal string |
| `installationDuration` | string | так | — |
| `description` | string | так | — |
| `isPublished` | boolean | так | — |
| `media` | array&lt;[PortfolioMediaResponseDto](#schema-portfoliomediaresponsedto)&gt; | так | — |

<a id="schema-productionjobresponsedto"></a>
### ProductionJobResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `createdAt` | string (date-time) | так | — |
| `updatedAt` | string (date-time) | так | — |
| `orderId` | string | так | — |
| `roomMeasurementId` | string | так | — |
| `materialId` | string | так | — |
| `status` | string | так | enum: `queued`, `cutting`, `welding`, `ready`, `cancelled` |
| `assignedTo` | string | ні | — |
| `plannedAreaM2` | string | так | Exact decimal string |
| `actualAreaM2` | string | ні | Exact decimal string |
| `startedAt` | string (date-time) | ні | — |
| `completedAt` | string (date-time) | ні | — |
| `notes` | string | ні | — |

<a id="schema-productionstatusdto"></a>
### ProductionStatusDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `status` | string | так | enum: `cutting`, `welding`, `cancelled` |

<a id="schema-publicleaddto"></a>
### PublicLeadDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `contactName` | string | так | minLength: `1`; maxLength: `120` |
| `contactPhone` | string | так | minLength: `1`; maxLength: `40` |
| `roomDescription` | string | ні | minLength: `1`; maxLength: `2000` |
| `calculation` | [CalculateDto](#schema-calculatedto) | ні | — |

<a id="schema-publicleadresponse"></a>
### PublicLeadResponse

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `status` | string | так | example: `"new"` |

<a id="schema-roommeasurementresponsedto"></a>
### RoomMeasurementResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `createdAt` | string (date-time) | так | — |
| `updatedAt` | string (date-time) | так | — |
| `roomId` | string | так | — |
| `version` | number | так | — |
| `measuredBy` | string | ні | — |
| `measuredAt` | string (date-time) | так | — |
| `shapeType` | string | так | enum: `rectangle`, `l_shape`, `polygon` |
| `geometry` | object | так | — |
| `fixtures` | object | ні | — |
| `areaM2` | string | так | Exact decimal string |
| `perimeterM` | string | так | Exact decimal string |
| `cornerCount` | number | так | — |
| `shrinkagePercent` | string | так | Exact decimal string |
| `cuttingAreaM2` | string | так | Exact decimal string |

<a id="schema-roomresponsedto"></a>
### RoomResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `createdAt` | string (date-time) | так | — |
| `updatedAt` | string (date-time) | так | — |
| `orderId` | string | так | — |
| `name` | string | так | — |
| `roomType` | string | так | enum: `living_room`, `kitchen`, `bedroom`, `bathroom`, `office`, `other` |
| `notes` | string | ні | — |
| `sortOrder` | number | так | — |

<a id="schema-servicecomponentdto"></a>
### ServiceComponentDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `serviceId` | string | так | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `quantityPerUnit` | string | так | pattern: `"^[0-9]{1,10}([.][0-9]{1,4})?$"`; example: `"20.5000"`; Non-negative decimal string; up to 10 integer and 4 fraction digits. |

<a id="schema-servicecomponentresponsedto"></a>
### ServiceComponentResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `serviceId` | string | так | — |
| `quantityPerUnit` | string | так | Exact decimal string |

<a id="schema-serviceresponsedto"></a>
### ServiceResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `createdAt` | string (date-time) | так | — |
| `updatedAt` | string (date-time) | так | — |
| `code` | string | так | — |
| `name` | string | так | — |
| `unit` | string | так | enum: `m2`, `m`, `pcs` |
| `defaultSalePrice` | string | так | Exact decimal string |
| `defaultLaborCost` | string | так | Exact decimal string |
| `isActive` | boolean | так | — |

<a id="schema-signedurlresponse"></a>
### SignedUrlResponse

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `url` | string (uri) | так | — |
| `expiresIn` | integer | так | example: `300` |

<a id="schema-statusresponse"></a>
### StatusResponse

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `status` | string | так | example: `"ok"` |

<a id="schema-stockbalanceresponsedto"></a>
### StockBalanceResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `createdAt` | string (date-time) | так | — |
| `updatedAt` | string (date-time) | так | — |
| `warehouseId` | string | так | — |
| `materialId` | string | так | — |
| `quantity` | string | так | Exact decimal string |

<a id="schema-stockitemdto"></a>
### StockItemDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `materialId` | string | так | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `quantity` | string | так | pattern: `"^-?[0-9]{1,10}([.][0-9]{1,4})?$"`; example: `"-2.5000"`; Signed decimal string. Negative values are allowed only for adjustment movements by the business rules. |
| `unitCost` | string | так | pattern: `"^[0-9]{1,12}([.][0-9]{1,2})?$"`; example: `"1250.50"`; Non-negative monetary string; up to 12 integer and 2 fraction digits. JSON numbers are not accepted. |

<a id="schema-stockmovementitemresponsedto"></a>
### StockMovementItemResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `materialId` | string | так | — |
| `quantity` | string | так | Exact decimal string |
| `unitCost` | string | так | Exact decimal string |

<a id="schema-stockmovementresponsedto"></a>
### StockMovementResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `createdAt` | string (date-time) | так | — |
| `updatedAt` | string (date-time) | так | — |
| `warehouseId` | string | так | — |
| `type` | string | так | enum: `receipt`, `issue`, `return`, `adjustment` |
| `status` | string | так | enum: `draft`, `posted`, `reversed` |
| `orderId` | string | ні | — |
| `teamId` | string | ні | — |
| `createdBy` | string | так | — |
| `postedAt` | string (date-time) | ні | — |
| `notes` | string | ні | — |
| `items` | array&lt;[StockMovementItemResponseDto](#schema-stockmovementitemresponsedto)&gt; | так | — |
| `reversalOf` | string | ні | — |

<a id="schema-teammemberresponsedto"></a>
### TeamMemberResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `createdAt` | string (date-time) | так | — |
| `updatedAt` | string (date-time) | так | — |
| `teamId` | string | так | — |
| `employeeId` | string | так | — |
| `joinedAt` | string (date-time) | так | — |
| `leftAt` | string (date-time) | ні | — |

<a id="schema-teamresponsedto"></a>
### TeamResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `createdAt` | string (date-time) | так | — |
| `updatedAt` | string (date-time) | так | — |
| `name` | string | так | — |
| `leaderId` | string | ні | — |
| `isActive` | boolean | так | — |

<a id="schema-testimonialresponsedto"></a>
### TestimonialResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `createdAt` | string (date-time) | так | — |
| `updatedAt` | string (date-time) | так | — |
| `authorName` | string | так | — |
| `rating` | number | так | — |
| `text` | string | так | — |
| `projectDescription` | string | ні | — |
| `reviewedAt` | string (date-time) | так | — |
| `isPublished` | boolean | так | — |

<a id="schema-transitionorderdto"></a>
### TransitionOrderDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `toStage` | string | так | enum: `new`, `measured`, `approved`, `production`, `installation`, `completed`, `cancelled` |
| `reason` | string | ні | minLength: `1`; maxLength: `2000` |

<a id="schema-updateappointmentdto"></a>
### UpdateAppointmentDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `orderId` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `type` | string | ні | enum: `measurement`, `installation`, `service` |
| `startsAt` | string | ні | example: `"2026-12-07T09:00:00.000Z"`; Strict ISO 8601 date. Use an explicit UTC offset for moments in time; date-only values are also accepted by the validator. |
| `endsAt` | string | ні | example: `"2026-12-07T09:00:00.000Z"`; Strict ISO 8601 date. Use an explicit UTC offset for moments in time; date-only values are also accepted by the validator. |
| `status` | string | ні | enum: `planned`, `en_route`, `in_progress`, `completed`, `cancelled` |
| `teamId` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `employeeId` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `notes` | string | ні | minLength: `1`; maxLength: `2000` |

<a id="schema-updatecatalogitemdto"></a>
### UpdateCatalogItemDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `code` | string | ні | minLength: `1`; maxLength: `2000` |
| `name` | string | ні | minLength: `1`; maxLength: `2000` |
| `unit` | string | ні | enum: `m2`, `m`, `pcs` |
| `salePrice` | string | ні | pattern: `"^[0-9]{1,12}([.][0-9]{1,2})?$"`; example: `"1250.50"`; Non-negative monetary string; up to 12 integer and 2 fraction digits. JSON numbers are not accepted. |
| `calculationBasis` | string | ні | enum: `area`, `perimeter`, `quantity`, `manual` |
| `isActive` | boolean | ні | — |
| `materials` | array&lt;[MaterialComponentDto](#schema-materialcomponentdto)&gt; | ні | maxItems: `200` |
| `services` | array&lt;[ServiceComponentDto](#schema-servicecomponentdto)&gt; | ні | maxItems: `200` |

<a id="schema-updateceilingsolutiondto"></a>
### UpdateCeilingSolutionDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `slug` | string | ні | minLength: `1`; maxLength: `2000` |
| `title` | string | ні | minLength: `1`; maxLength: `2000` |
| `description` | string | ні | minLength: `1`; maxLength: `2000` |
| `category` | string | ні | minLength: `1`; maxLength: `2000` |
| `startingPrice` | string | ні | pattern: `"^[0-9]{1,12}([.][0-9]{1,2})?$"`; example: `"1250.50"`; Non-negative monetary string; up to 12 integer and 2 fraction digits. JSON numbers are not accepted. |
| `priceUnit` | string | ні | enum: `m2`, `m`, `pcs` |
| `features` | array&lt;string&gt; | ні | maxItems: `200` |
| `isPublished` | boolean | ні | — |
| `sortOrder` | integer | ні | minimum: `0`; maximum: `1000000` |

<a id="schema-updatecustomerdto"></a>
### UpdateCustomerDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `type` | string | ні | enum: `individual`, `company` |
| `name` | string | ні | minLength: `1`; maxLength: `2000` |
| `phone` | string | ні | minLength: `1`; maxLength: `40` |
| `email` | string (email) | ні | maxLength: `254`; example: `"manager@example.com"`; Email is trimmed and normalized to lowercase. |
| `notes` | string | ні | minLength: `1`; maxLength: `2000` |

<a id="schema-updateemployeedto"></a>
### UpdateEmployeeDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `userId` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `name` | string | ні | minLength: `1`; maxLength: `2000` |
| `phone` | string | ні | minLength: `1`; maxLength: `40` |
| `position` | string | ні | minLength: `1`; maxLength: `2000` |
| `isActive` | boolean | ні | — |

<a id="schema-updateestimatedto"></a>
### UpdateEstimateDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `currency` | string | ні | enum: `UAH` |
| `discountAmount` | string | ні | pattern: `"^[0-9]{1,12}([.][0-9]{1,2})?$"`; example: `"1250.50"`; Non-negative monetary string; up to 12 integer and 2 fraction digits. JSON numbers are not accepted. |
| `validUntil` | string | ні | example: `"2026-12-07T09:00:00.000Z"`; Strict ISO 8601 date. Use an explicit UTC offset for moments in time; date-only values are also accepted by the validator. |

<a id="schema-updatefaqitemdto"></a>
### UpdateFaqItemDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `question` | string | ні | minLength: `1`; maxLength: `2000` |
| `answer` | string | ні | minLength: `1`; maxLength: `2000` |
| `sortOrder` | integer | ні | minimum: `0`; maximum: `1000000` |
| `isPublished` | boolean | ні | — |

<a id="schema-updateleaddto"></a>
### UpdateLeadDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `customerId` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `contactName` | string | ні | minLength: `1`; maxLength: `2000` |
| `contactPhone` | string | ні | minLength: `1`; maxLength: `40` |
| `roomDescription` | string | ні | minLength: `1`; maxLength: `2000` |
| `source` | string | ні | enum: `website`, `phone`, `referral`, `manual`, `other` |
| `assignedTo` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `lostReason` | string | ні | minLength: `1`; maxLength: `2000` |

<a id="schema-updatematerialcategorydto"></a>
### UpdateMaterialCategoryDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `name` | string | ні | minLength: `1`; maxLength: `2000` |

<a id="schema-updatematerialdto"></a>
### UpdateMaterialDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `sku` | string | ні | minLength: `1`; maxLength: `2000` |
| `name` | string | ні | minLength: `1`; maxLength: `2000` |
| `categoryId` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `unit` | string | ні | enum: `m2`, `m`, `pcs` |
| `manufacturer` | string | ні | minLength: `1`; maxLength: `2000` |
| `attributes` | object | ні | — |
| `defaultPurchasePrice` | string | ні | pattern: `"^[0-9]{1,12}([.][0-9]{1,2})?$"`; example: `"1250.50"`; Non-negative monetary string; up to 12 integer and 2 fraction digits. JSON numbers are not accepted. |
| `isActive` | boolean | ні | — |

<a id="schema-updateorderattachmentdto"></a>
### UpdateOrderAttachmentDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `mediaFileId` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `type` | string | ні | enum: `photo`, `drawing`, `document`, `other` |

<a id="schema-updateorderdto"></a>
### UpdateOrderDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `customerId` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `managerId` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `city` | string | ні | minLength: `1`; maxLength: `2000` |
| `streetAddress` | string | ні | minLength: `1`; maxLength: `2000` |
| `apartment` | string | ні | minLength: `1`; maxLength: `2000` |
| `accessNotes` | string | ні | minLength: `1`; maxLength: `2000` |
| `source` | string | ні | enum: `website`, `phone`, `referral`, `manual`, `other` |
| `notes` | string | ні | minLength: `1`; maxLength: `2000` |

<a id="schema-updateportfolioprojectdto"></a>
### UpdatePortfolioProjectDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `title` | string | ні | minLength: `1`; maxLength: `2000` |
| `roomType` | string | ні | enum: `living_room`, `kitchen`, `bedroom`, `bathroom`, `office`, `other` |
| `areaM2` | string | ні | pattern: `"^[0-9]{1,10}([.][0-9]{1,4})?$"`; example: `"20.5000"`; Non-negative decimal string; up to 10 integer and 4 fraction digits. |
| `totalPrice` | string | ні | pattern: `"^[0-9]{1,12}([.][0-9]{1,2})?$"`; example: `"1250.50"`; Non-negative monetary string; up to 12 integer and 2 fraction digits. JSON numbers are not accepted. |
| `installationDuration` | string | ні | minLength: `1`; maxLength: `2000` |
| `description` | string | ні | minLength: `1`; maxLength: `2000` |
| `isPublished` | boolean | ні | — |
| `media` | array&lt;[PortfolioMediaDto](#schema-portfoliomediadto)&gt; | ні | maxItems: `200` |

<a id="schema-updateproductionjobdto"></a>
### UpdateProductionJobDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `orderId` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `roomMeasurementId` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `materialId` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `assignedTo` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `plannedAreaM2` | string | ні | pattern: `"^[0-9]{1,10}([.][0-9]{1,4})?$"`; example: `"20.5000"`; Non-negative decimal string; up to 10 integer and 4 fraction digits. |
| `notes` | string | ні | minLength: `1`; maxLength: `2000` |

<a id="schema-updateroomdto"></a>
### UpdateRoomDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `name` | string | ні | minLength: `1`; maxLength: `2000` |
| `roomType` | string | ні | enum: `living_room`, `kitchen`, `bedroom`, `bathroom`, `office`, `other` |
| `notes` | string | ні | minLength: `1`; maxLength: `2000` |
| `sortOrder` | integer | ні | minimum: `0`; maximum: `1000000` |

<a id="schema-updateservicedto"></a>
### UpdateServiceDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `code` | string | ні | minLength: `1`; maxLength: `2000` |
| `name` | string | ні | minLength: `1`; maxLength: `2000` |
| `unit` | string | ні | enum: `m2`, `m`, `pcs` |
| `defaultSalePrice` | string | ні | pattern: `"^[0-9]{1,12}([.][0-9]{1,2})?$"`; example: `"1250.50"`; Non-negative monetary string; up to 12 integer and 2 fraction digits. JSON numbers are not accepted. |
| `defaultLaborCost` | string | ні | pattern: `"^[0-9]{1,12}([.][0-9]{1,2})?$"`; example: `"1250.50"`; Non-negative monetary string; up to 12 integer and 2 fraction digits. JSON numbers are not accepted. |
| `isActive` | boolean | ні | — |

<a id="schema-updatestockmovementdto"></a>
### UpdateStockMovementDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `warehouseId` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `type` | string | ні | enum: `receipt`, `issue`, `return`, `adjustment` |
| `orderId` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `teamId` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `notes` | string | ні | minLength: `1`; maxLength: `2000` |
| `items` | array&lt;[StockItemDto](#schema-stockitemdto)&gt; | ні | minItems: `1`; maxItems: `200` |

<a id="schema-updateteamdto"></a>
### UpdateTeamDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `name` | string | ні | minLength: `1`; maxLength: `2000` |
| `leaderId` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `isActive` | boolean | ні | — |

<a id="schema-updatetestimonialdto"></a>
### UpdateTestimonialDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `authorName` | string | ні | minLength: `1`; maxLength: `2000` |
| `rating` | integer | ні | minimum: `1`; maximum: `5` |
| `text` | string | ні | minLength: `1`; maxLength: `2000` |
| `projectDescription` | string | ні | minLength: `1`; maxLength: `2000` |
| `reviewedAt` | string | ні | example: `"2026-12-07T09:00:00.000Z"`; Strict ISO 8601 date. Use an explicit UTC offset for moments in time; date-only values are also accepted by the validator. |
| `isPublished` | boolean | ні | — |

<a id="schema-updateuserdto"></a>
### UpdateUserDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `email` | string (email) | ні | maxLength: `254`; example: `"manager@example.com"`; Email is trimmed and normalized to lowercase. |
| `displayName` | string | ні | minLength: `1`; maxLength: `120` |
| `role` | string | ні | enum: `admin`, `manager`, `warehouse`, `measurer`, `installer` |
| `isActive` | boolean | ні | — |
| `password` | string | ні | minLength: `12`; maxLength: `128` |

<a id="schema-updatewarehousedto"></a>
### UpdateWarehouseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `name` | string | ні | minLength: `1`; maxLength: `2000` |
| `address` | string | ні | minLength: `1`; maxLength: `2000` |
| `isActive` | boolean | ні | — |

<a id="schema-updatewarehousematerialsettingdto"></a>
### UpdateWarehouseMaterialSettingDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `warehouseId` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `materialId` | string | ні | pattern: `"^[a-fA-F0-9]{24}$"`; example: `"507f1f77bcf86cd799439011"`; MongoDB ObjectId: 24 hexadecimal characters. |
| `minimumQuantity` | string | ні | pattern: `"^[0-9]{1,10}([.][0-9]{1,4})?$"`; example: `"20.5000"`; Non-negative decimal string; up to 10 integer and 4 fraction digits. |

<a id="schema-uploadresponse"></a>
### UploadResponse

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `file` | [MediaFileResponseDto](#schema-mediafileresponsedto) | так | — |
| `uploadUrl` | string (uri) | так | — |
| `expiresIn` | integer | так | example: `300` |
| `method` | string | так | enum: `PUT` |
| `headers` | object | так | — |

<a id="schema-userresponsedto"></a>
### UserResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `createdAt` | string (date-time) | так | — |
| `updatedAt` | string (date-time) | так | — |
| `email` | string | так | — |
| `displayName` | string | так | — |
| `role` | string | так | enum: `admin`, `manager`, `warehouse`, `measurer`, `installer` |
| `isActive` | boolean | так | — |

<a id="schema-warehousematerialsettingresponsedto"></a>
### WarehouseMaterialSettingResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `createdAt` | string (date-time) | так | — |
| `updatedAt` | string (date-time) | так | — |
| `warehouseId` | string | так | — |
| `materialId` | string | так | — |
| `minimumQuantity` | string | так | Exact decimal string |

<a id="schema-warehouseresponsedto"></a>
### WarehouseResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `createdAt` | string (date-time) | так | — |
| `updatedAt` | string (date-time) | так | — |
| `name` | string | так | — |
| `address` | string | ні | — |
| `isActive` | boolean | так | — |

<a id="schema-worklogresponsedto"></a>
### WorkLogResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `createdAt` | string (date-time) | так | — |
| `updatedAt` | string (date-time) | так | — |
| `employeeId` | string | так | — |
| `orderId` | string | так | — |
| `appointmentId` | string | ні | — |
| `serviceId` | string | так | — |
| `quantity` | string | так | Exact decimal string |
| `performedAt` | string (date-time) | так | — |
| `rateSnapshot` | string | так | Exact decimal string |
| `amount` | string | так | Exact decimal string |

<a id="schema-workshiftresponsedto"></a>
### WorkShiftResponseDto

| Поле | Тип | Обов’язкове | Обмеження / пояснення |
|---|---|---|---|
| `id` | string | так | — |
| `createdAt` | string (date-time) | так | — |
| `updatedAt` | string (date-time) | так | — |
| `employeeId` | string | так | — |
| `startedAt` | string (date-time) | так | — |
| `endedAt` | string (date-time) | ні | — |
| `notes` | string | ні | — |
