import type { INestApplication } from '@nestjs/common';
import { ModulesContainer, Reflector } from '@nestjs/core';
import { DocumentBuilder, OpenAPIObject, OperationObject, SwaggerModule } from '@nestjs/swagger';

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const decimal = {
  type: 'string' as const,
  description: 'Exact decimal string',
  example: '1250.50',
};
const page = (name: string) => ({
  type: 'object' as const,
  required: ['items', 'meta'],
  properties: {
    items: { type: 'array' as const, items: ref(name) },
    meta: {
      type: 'object' as const,
      required: ['page', 'limit', 'total', 'totalPages', 'hasNextPage', 'hasPreviousPage'],
      properties: {
        page: { type: 'integer' as const, minimum: 1 },
        limit: { type: 'integer' as const, minimum: 1, maximum: 100 },
        total: { type: 'integer' as const, minimum: 0 },
        totalPages: { type: 'integer' as const, minimum: 0 },
        hasNextPage: { type: 'boolean' as const },
        hasPreviousPage: { type: 'boolean' as const },
      },
    },
  },
});

const commandDescriptions: Record<string, string> = {
  convert:
    'Atomically creates/selects a customer, creates an order and marks the lead converted. A repeat returns the existing order. Lost leads cannot be converted.',
  transitions:
    'Moves the order to the next allowed stage and appends history in one transaction. measured requires a measurement for every room; approved requires an accepted estimate. Completed/cancelled orders are terminal.',
  accept:
    'Accepts a non-empty draft/sent estimate. Supersedes the previous accepted version atomically. Accepted versions are immutable; a repeated accept of the same accepted version returns it.',
  post: 'Posts a draft stock movement and updates balances atomically. Rejects insufficient stock. A repeat does not apply the movement twice.',
  reverse:
    'Creates and posts a compensating adjustment, then marks the original movement reversed. A repeat returns the same reversal. All writes roll back if compensation would make stock negative.',
  close:
    'Closes an open work shift. endedAt must be on or after startedAt. An already closed shift cannot be closed again.',
  leave:
    'Closes team membership without deleting its history. leftAt must be on or after joinedAt.',
  complete:
    'Completes a cutting/welding production job and records actualAreaM2. Warehouse consumption is recorded separately with an issue movement.',
  confirm:
    'Reads object metadata from S3 and verifies declared ContentLength and ContentType. Marks the file ready. Requires an existing configured S3 bucket.',
  download:
    'Returns a signed S3 URL valid for 300 seconds; the object must be ready. Public download additionally requires a reference from published portfolio content.',
};

/** Read the same metadata as the guards, rather than maintaining a second role matrix. */
function accessMetadata(app: INestApplication) {
  const result = new Map<string, { public: boolean; roles: string[] }>();
  const reflector = app.get(Reflector);
  for (const module of app.get(ModulesContainer).values()) {
    for (const controller of module.controllers.values()) {
      const type = controller.metatype;
      if (!type) continue;
      for (const name of Object.getOwnPropertyNames(type.prototype)) {
        const method = type.prototype[name];
        if (name === 'constructor' || typeof method !== 'function') continue;
        const isPublic = reflector.getAllAndOverride<boolean>('public', [method, type]) ?? false;
        result.set(`${type.name}_${name}`, {
          public: isPublic,
          roles: isPublic
            ? []
            : (reflector.getAllAndOverride<string[]>('roles', [method, type]) ?? ['admin']),
        });
      }
    }
  }
  return result;
}

export function createOpenApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('StelyaPro API')
    .setDescription(
      `REST API for the public website and ERP. Base path: /api/v1.

POST /api/v1/auth/login creates a session and sets HttpOnly AccessToken (JWT, default 900 seconds) and RefreshToken (opaque, default absolute 30 days) cookies. POST /api/v1/auth/refresh rotates the refresh cookie and returns a new pair; replay revokes the session. POST /api/v1/auth/logout revokes the current session and clears cookies. AccessToken is also returned in JSON for Bearer clients; RefreshToken is cookie-only. An explicit Authorization header takes precedence over AccessToken cookie. Password changes and account deactivation invalidate prior sessions. Browser fetch uses credentials: include; CORS allows only configured origins. Cookie mutations require an allowed Origin or X-CSRF-Protection: 1 for non-browser clients. No public registration endpoint.

Lists return { items, meta }. Defaults: page=1, limit=20, sortBy=createdAt, sortOrder=desc. page is 1–10000; limit is 1–100. Allowed sort fields and filters are resource-specific; unsupported inputs return 400. Equal values use id as a stable tie-breaker. search is literal, case-insensitive, not a client-supplied regex.

Money and quantities are decimal strings, not JSON numbers. Dates are ISO 8601; send timestamps with UTC offsets. IDs are MongoDB ObjectId strings. Omitted optional fields differ from null: null does not clear required fields. Server-owned state, totals and audit fields are not writable via generic PATCH.

MongoDB transactions require a replica set. Production area shrinkage uses the explicit MVP assumption area × (1 − percent/100)². File operations require an existing S3 bucket. The public calculator is preliminary, not an accepted estimate.

Login: 10 requests/minute/IP; refresh and logout each have independent 60/minute/IP limits. All public website API routes combined: 60/minute/IP. Fixed windows, shared through MongoDB. On 429 observe Retry-After. Ordinary POST creation has no general Idempotency-Key; do not blindly retry payments.`,
    )
    .setVersion('0.1.0')
    .addBearerAuth()
    .addCookieAuth('AccessToken', { type: 'apiKey', in: 'cookie' }, 'cookieAccess')
    .addCookieAuth('RefreshToken', { type: 'apiKey', in: 'cookie' }, 'cookieRefresh')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  const schemas = ((document.components ??= {}).schemas ??= {});
  Object.assign(schemas, {
    ErrorResponse: {
      type: 'object',
      required: ['statusCode', 'message'],
      properties: {
        statusCode: { type: 'integer' },
        message: { oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }] },
      },
    },
    LoginResponse: {
      type: 'object',
      required: ['accessToken', 'tokenType', 'expiresIn', 'refreshExpiresIn'],
      properties: {
        accessToken: { type: 'string' },
        tokenType: { type: 'string', enum: ['Bearer'] },
        expiresIn: { type: 'integer', example: 900 },
        refreshExpiresIn: { type: 'integer', example: 2592000 },
      },
    },
    LogoutResponse: {
      type: 'object',
      required: ['message'],
      properties: { message: { type: 'string', example: 'Logged out' } },
    },
    CurrentUserResponse: {
      type: 'object',
      required: ['id', 'role', 'email'],
      properties: {
        id: { type: 'string' },
        role: { type: 'string', enum: ['admin', 'manager', 'warehouse', 'measurer', 'installer'] },
        email: { type: 'string', format: 'email' },
      },
    },
    PublicLeadResponse: {
      type: 'object',
      required: ['id', 'status'],
      properties: { id: { type: 'string' }, status: { type: 'string', example: 'new' } },
    },
    SignedUrlResponse: {
      type: 'object',
      required: ['url', 'expiresIn'],
      properties: {
        url: { type: 'string', format: 'uri' },
        expiresIn: { type: 'integer', example: 300 },
      },
    },
    UploadResponse: {
      type: 'object',
      required: ['file', 'uploadUrl', 'expiresIn', 'method', 'headers'],
      properties: {
        file: ref('MediaFileResponseDto'),
        uploadUrl: { type: 'string', format: 'uri' },
        expiresIn: { type: 'integer', example: 300 },
        method: { type: 'string', enum: ['PUT'] },
        headers: { type: 'object', additionalProperties: { type: 'string' } },
      },
    },
    CalculationLineResponse: {
      type: 'object',
      required: ['catalogItemId', 'name', 'unit', 'quantity', 'unitPrice', 'lineTotal'],
      properties: {
        catalogItemId: { type: 'string' },
        name: { type: 'string' },
        unit: { type: 'string', enum: ['m2', 'm', 'pcs'] },
        quantity: decimal,
        unitPrice: decimal,
        lineTotal: decimal,
      },
    },
    CalculationResponse: {
      type: 'object',
      required: ['currency', 'items', 'totalAmount', 'preliminary', 'calculatedAt'],
      properties: {
        currency: { type: 'string', enum: ['UAH'] },
        items: { type: 'array', items: ref('CalculationLineResponse') },
        totalAmount: decimal,
        preliminary: { type: 'boolean', example: true },
        calculatedAt: { type: 'string', format: 'date-time' },
      },
    },
    PaymentBalanceResponse: {
      type: 'object',
      required: [
        'orderId',
        'currency',
        'acceptedTotal',
        'paidAmount',
        'debtAmount',
        'overpaidAmount',
        'hasAcceptedEstimate',
      ],
      properties: {
        orderId: { type: 'string' },
        currency: { type: 'string', enum: ['UAH'] },
        acceptedTotal: decimal,
        paidAmount: decimal,
        debtAmount: decimal,
        overpaidAmount: decimal,
        hasAcceptedEstimate: { type: 'boolean' },
      },
    },
    OrderFinancialResponse: {
      allOf: [
        ref('OrderResponseDto'),
        {
          type: 'object',
          properties: {
            acceptedTotal: decimal,
            estimatedCost: decimal,
            paidAmount: decimal,
            debtAmount: decimal,
            plannedMarginAmount: decimal,
          },
        },
      ],
    },
    LowStockResponse: {
      allOf: [
        ref('WarehouseMaterialSettingResponseDto'),
        { type: 'object', properties: { quantity: decimal, materialName: { type: 'string' } } },
      ],
    },
    DashboardResponse: {
      type: 'object',
      required: ['currency', 'stages', 'newLeads', 'upcomingAppointments', 'totals'],
      properties: {
        currency: { type: 'string', enum: ['UAH'] },
        stages: {
          type: 'array',
          items: {
            type: 'object',
            properties: { stage: { type: 'string' }, count: { type: 'integer' } },
          },
        },
        newLeads: { type: 'integer' },
        upcomingAppointments: { type: 'integer' },
        totals: {
          type: 'object',
          properties: {
            acceptedTotal: decimal,
            paidAmount: decimal,
            debtAmount: decimal,
            plannedMarginAmount: decimal,
          },
        },
      },
    },
  });
  const metadata = accessMetadata(app);
  const methodNames = new Set(['get', 'post', 'patch', 'delete', 'put', 'head', 'options']);
  for (const [path, pathItem] of Object.entries(document.paths)) {
    for (const [method, value] of Object.entries(pathItem ?? {})) {
      if (!methodNames.has(method) || !value || typeof value !== 'object') continue;
      const operation = value as OperationObject;
      const access = metadata.get(operation.operationId ?? '');
      if (access) {
        Object.assign(operation, { 'x-public': access.public, 'x-roles': access.roles });
        operation.security = access.public ? [] : [{ bearer: [] }, { cookieAccess: [] }];
        if (path.endsWith('/auth/refresh')) operation.security = [{ cookieRefresh: [] }];
      }
      operation.summary ||= `${method.toUpperCase()} ${path}`;
      const suffix = path.split('/').at(-1)!;
      const paragraphs = [
        operation.description,
        access?.public
          ? path.endsWith('/auth/refresh')
            ? 'Access: valid RefreshToken cookie; current AccessToken is not required.'
            : path.endsWith('/auth/logout')
              ? 'Access: optional refresh/access credentials; logout is idempotent and clears cookies.'
              : 'Access: public.'
          : `Allowed roles: ${access?.roles.join(', ') ?? 'admin'}.`,
        commandDescriptions[suffix],
      ];
      if (
        method === 'get' &&
        operation.parameters?.some((parameter) => 'name' in parameter && parameter.name === 'limit')
      )
        paragraphs.push(
          'Paginated response: items + meta. See query defaults and limits below. Unsupported sort fields/filters return 400.',
        );
      if (method === 'patch' && path.endsWith('/items/{itemId}')) {
        paragraphs.push(
          'Replaces the entire draft estimate item, not a partial merge. Send all required inputs again. Catalog items take a new server-side price/cost snapshot. Returns the entire recalculated estimate.',
        );
      } else if (method === 'patch')
        paragraphs.push(
          'Only explicitly writable DTO fields are accepted. Omit unchanged fields; null is not a clearing operation. State-specific service restrictions also apply.',
        );
      const restrictions: Record<string, string> = {
        '/api/v1/orders/{id}':
          'PATCH restrictions: customerId and source are immutable, including resubmitting the same value. Completed/cancelled orders cannot be updated. Address, notes and manager fields use the declared DTO.',
        '/api/v1/rooms/{id}':
          'PATCH restrictions: parent order must be new or measured. Rooms are locked after approval.',
        '/api/v1/leads/{id}':
          'PATCH restrictions: converted leads are immutable. State is changed through the status or convert command, not ordinary PATCH.',
        '/api/v1/estimates/{id}':
          'PATCH restrictions: draft only; discount must not exceed subtotal. Currency is immutable. validUntil is an expiry timestamp. Item changes use dedicated item routes.',
        '/api/v1/stock-movements/{id}':
          'PATCH restrictions: draft only. Posted documents require a compensating reverse, not editing.',
        '/api/v1/warehouse-material-settings/{id}':
          'PATCH restrictions: warehouseId and materialId are immutable. Change minimumQuantity or create another pair.',
        '/api/v1/production-jobs/{id}':
          'PATCH restrictions: orderId, roomMeasurementId, materialId and plannedAreaM2 are immutable. Only assignment/notes may be updated before ready/cancelled. Create another job to change its specification.',
      };
      if (method === 'patch' && restrictions[path]) paragraphs.push(restrictions[path]);
      operation.description = paragraphs.filter(Boolean).join('\n\n');
      const status =
        Object.keys(operation.responses).find((code) => /^2\d\d$/.test(code)) ??
        (method === 'post' ? '201' : '200');
      const response = operation.responses[status];
      if (response && !('$ref' in response) && !response.description)
        response.description = 'Successful response.';
      let schemaName: string | undefined;
      if (path.endsWith('/auth/login') || path.endsWith('/auth/refresh'))
        schemaName = 'LoginResponse';
      else if (path.endsWith('/auth/logout')) schemaName = 'LogoutResponse';
      else if (path.endsWith('/auth/me')) schemaName = 'CurrentUserResponse';
      else if (path.endsWith('/public/leads') && method === 'post')
        schemaName = 'PublicLeadResponse';
      else if (path.endsWith('/calculations')) schemaName = 'CalculationResponse';
      else if (path.endsWith('/payment-balance')) schemaName = 'PaymentBalanceResponse';
      else if (path.endsWith('/dashboard')) schemaName = 'DashboardResponse';
      else if (suffix === 'download') schemaName = 'SignedUrlResponse';
      else if (path === '/api/v1/media' && method === 'post') schemaName = 'UploadResponse';
      else if (suffix === 'confirm') schemaName = 'MediaFileResponseDto';
      else if (path.includes('/estimates/') && method !== 'get') schemaName = 'EstimateResponseDto';
      else if (suffix === 'convert' || suffix === 'transitions') schemaName = 'OrderResponseDto';
      else if (path.includes('/stock-movements/') && method === 'post')
        schemaName = 'StockMovementResponseDto';
      else if (path.includes('/production-jobs/') && method === 'post')
        schemaName = 'ProductionJobResponseDto';
      else if (suffix === 'close') schemaName = 'WorkShiftResponseDto';
      else if (suffix === 'leave') schemaName = 'TeamMemberResponseDto';
      else if (path.includes('/payments/') && method === 'post') schemaName = 'PaymentResponseDto';
      else if (path.includes('/leads/') && method === 'post') schemaName = 'LeadResponseDto';
      if (!schemaName && response && !('$ref' in response) && !response.content) {
        const candidate = `${operation.operationId?.split('Controller_')[0]}ResponseDto`;
        if (schemas[candidate]) schemaName = candidate;
        const body = operation.requestBody;
        if (!schemaName && body && !('$ref' in body)) {
          const requestSchema = body.content['application/json']?.schema;
          if (requestSchema && '$ref' in requestSchema) {
            const name = requestSchema.$ref
              .split('/')
              .at(-1)
              ?.replace(/^(Create|Update)/, '')
              .replace(/Dto$/, 'ResponseDto');
            if (name && schemas[name]) schemaName = name;
          }
        }
      }
      if (schemaName)
        operation.responses[status] = {
          description: 'Successful response.',
          content: {
            'application/json': {
              schema:
                method === 'get' &&
                operation.parameters?.some(
                  (parameter) => 'name' in parameter && parameter.name === 'limit',
                )
                  ? page(schemaName)
                  : ref(schemaName),
            },
          },
        };
      if (path.endsWith('/reports/order-financials') || path.endsWith('/reports/debts'))
        operation.responses[status] = {
          description: 'Paginated financial report; margin is planned.',
          content: { 'application/json': { schema: page('OrderFinancialResponse') } },
        };
      if (path.endsWith('/reports/low-stock'))
        operation.responses[status] = {
          description: 'Paginated quantities below configured thresholds.',
          content: { 'application/json': { schema: page('LowStockResponse') } },
        };
      if (path.startsWith('/api/v1/auth/')) {
        const successful = operation.responses[status];
        if (successful && !('$ref' in successful)) {
          successful.headers = {
            ...(successful.headers ?? {}),
            'Cache-Control': { schema: { type: 'string', example: 'no-store' } },
          };
          if (method === 'post')
            successful.headers['Set-Cookie'] = {
              description:
                'Two separate Set-Cookie values for HttpOnly AccessToken and RefreshToken. Refresh never appears in JSON. Logout expires both cookies with matching Path/Domain.',
              schema: { type: 'array', items: { type: 'string' } },
            };
        }
      }
      if (
        ['post', 'patch', 'delete'].includes(method) &&
        (!access?.public || path.startsWith('/api/v1/auth/'))
      ) {
        (operation.parameters ??= []).push({
          name: 'X-CSRF-Protection',
          in: 'header',
          required: false,
          schema: { type: 'string', enum: ['1'] },
          description:
            'Required for non-browser cookie mutations without Origin. Browsers normally supply an allowed Origin automatically. Not an authentication credential.',
        });
      }
      const errors: Record<string, string> = {
        '400': 'Invalid DTO, unsupported query or business rule violation.',
        '500': 'Unexpected server error. Check current state before retrying writes.',
      };
      if (!access?.public)
        Object.assign(errors, {
          '401': 'Missing/invalid/expired token or inactive account.',
          '403': 'The active user role is not allowed.',
        });
      if (path.endsWith('/auth/login'))
        errors['401'] = 'Invalid login credentials or inactive account.';
      if (path.endsWith('/auth/refresh'))
        errors['401'] = 'Missing, expired, revoked or replayed RefreshToken. Cookies are cleared.';
      if (path.startsWith('/api/v1/auth/') && method === 'post')
        errors['403'] = 'Cookie CSRF/Origin check failed.';
      if (path.includes('{'))
        errors['404'] =
          'Referenced resource not found (some reference validation failures return 400).';
      if (
        ['post', 'patch', 'delete'].includes(method) &&
        !path.startsWith('/api/v1/auth/') &&
        !path.endsWith('/calculations')
      )
        errors['409'] = 'Unique constraint or resource state conflict. Reload before retrying.';
      if (path.includes('/public/') || (path.startsWith('/api/v1/auth/') && method === 'post'))
        errors['429'] = 'Rate limit reached. Observe the Retry-After header.';
      if (path.includes('/media'))
        errors['503'] = 'S3 not configured or object metadata unavailable.';
      for (const [code, description] of Object.entries(errors))
        operation.responses[code] ??= {
          description,
          content: { 'application/json': { schema: ref('ErrorResponse') } },
        };
      if (operation.responses['429'] && !('$ref' in operation.responses['429']))
        operation.responses['429'].headers = {
          'Retry-After': {
            description: 'Seconds until the fixed window ends.',
            schema: { type: 'integer', minimum: 1, maximum: 60 },
          },
        };
    }
  }
  const visited = new Set<string>();
  const visitRequestSchema = (schema: unknown): void => {
    if (!schema || typeof schema !== 'object') return;
    const value = schema as Record<string, unknown>;
    if (typeof value.$ref === 'string') {
      const name = value.$ref.split('/').at(-1)!;
      if (visited.has(name)) return;
      visited.add(name);
      const target = schemas[name];
      if (target && !('$ref' in target)) {
        if (target.properties) target.additionalProperties = false;
        visitRequestSchema(target);
      }
      return;
    }
    for (const child of Object.values(value)) {
      if (Array.isArray(child)) child.forEach(visitRequestSchema);
      else visitRequestSchema(child);
    }
  };
  for (const item of Object.values(document.paths)) {
    for (const [method, operation] of Object.entries(item ?? {})) {
      if (!methodNames.has(method) || !operation || typeof operation !== 'object') continue;
      const body = (operation as OperationObject).requestBody;
      if (body && !('$ref' in body)) visitRequestSchema(body.content['application/json']?.schema);
    }
  }
  return document;
}
