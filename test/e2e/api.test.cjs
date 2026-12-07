const { test } = require('node:test');
const assert = require('node:assert/strict');
const { MongoMemoryReplSet } = require('mongodb-memory-server');

// A real temporary MongoDB replica set, not mocked repositories.
test('StelyaPro REST API integration', { timeout: 300000 }, async (t) => {
  const mongo = await MongoMemoryReplSet.create({
    replSet: { count: 1 },
    binary: { version: '8.0.16' },
  });
  process.env.NODE_ENV = 'test';
  process.env.AUTH_COOKIE_SECURE = 'false';
  process.env.AUTH_COOKIE_SAME_SITE = 'lax';
  process.env.AUTH_COOKIE_DOMAIN = '';
  process.env.AUTH_ACCESS_TTL_SECONDS = '900';
  process.env.AUTH_REFRESH_TTL_SECONDS = '2592000';
  process.env.CORS_ORIGINS = 'https://erp.example.test';
  process.env.MONGODB_URI = mongo.getUri('stelyapro_test');
  process.env.JWT_SECRET = 'integration-test-only-secret-at-least-32-characters';
  process.env.BOOTSTRAP_ADMIN_EMAIL = 'admin@example.test';
  process.env.BOOTSTRAP_ADMIN_PASSWORD = 'integration-password-123';
  process.env.S3_BUCKET = '';
  const { createApp } = require('../../dist/app');
  const { getConnectionToken } = require('@nestjs/mongoose');
  let app;
  try {
    app = await createApp({ logger: ['error'] });
    await app.listen(0, '127.0.0.1');
    const connection = app.get(getConnectionToken());
    await Promise.all(connection.modelNames().map((name) => connection.model(name).init()));
    const base = await app.getUrl();
    let token;
    async function request(method, path, body, expected = 200, auth = true) {
      const response = await fetch(base + path, {
        method,
        headers: {
          ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
          ...(auth && token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const text = await response.text();
      let result;
      try {
        result = JSON.parse(text);
      } catch {
        result = text;
      }
      assert.equal(response.status, expected, `${method} ${path}: ${text}`);
      return result;
    }
    const api = '/api/v1';
    let customer,
      lead,
      order,
      room,
      measurement,
      material,
      category,
      service,
      catalog,
      estimate,
      employee,
      team,
      shift,
      appointment,
      warehouse,
      receipt,
      issue,
      payment,
      production;

    await t.test('public health, protected ERP, login, password redaction', async () => {
      assert.deepEqual(await request('GET', '/'), { status: 'ok' });
      await request('GET', api + '/customers', undefined, 401, false);
      await request(
        'POST',
        api + '/auth/login',
        { email: 'admin@example.test', password: 'wrong' },
        401,
        false,
      );
      const login = await request(
        'POST',
        api + '/auth/login',
        { email: 'admin@example.test', password: process.env.BOOTSTRAP_ADMIN_PASSWORD },
        200,
        false,
      );
      token = login.accessToken;
      assert.equal((await request('GET', api + '/auth/me')).role, 'admin');
      const users = await request('GET', api + '/users');
      assert.equal(users.items.length, 1);
      assert.ok(!JSON.stringify(users).includes('passwordHash'));
      assert.ok(!JSON.stringify(users).includes(process.env.BOOTSTRAP_ADMIN_PASSWORD));
    });
    await t.test(
      'pagination boundaries, safe sorting, stable equal values, literal search',
      async () => {
        for (let i = 0; i < 3; i++)
          await request(
            'POST',
            api + '/customers',
            { name: 'Same name', phone: '+380111111111' },
            201,
          );
        const one = await request(
          'GET',
          api + '/customers?page=1&limit=2&sortBy=name&sortOrder=asc',
        );
        const two = await request(
          'GET',
          api + '/customers?page=2&limit=2&sortBy=name&sortOrder=asc',
        );
        assert.equal(one.meta.total, 3);
        assert.equal(one.meta.totalPages, 2);
        assert.equal(one.meta.hasNextPage, true);
        assert.equal(two.items.length, 1);
        assert.equal(two.meta.hasPreviousPage, true);
        assert.equal(new Set([...one.items, ...two.items].map((item) => item.id)).size, 3);
        const descending = await request(
          'GET',
          api + '/customers?limit=100&sortBy=name&sortOrder=desc',
        );
        assert.deepEqual(
          descending.items.map((x) => x.id),
          [...one.items, ...two.items].map((x) => x.id).reverse(),
        );
        const empty = await request('GET', api + '/customers?search=%2E%2A');
        assert.equal(empty.meta.total, 0);
        assert.equal(empty.meta.totalPages, 0);
        for (const query of [
          'page=0',
          'page=1.5',
          'limit=101',
          'limit=-1',
          'sortBy=passwordHash',
          'sortOrder=up',
          'unknown=value',
          'status=active',
          'isActive=notboolean',
        ])
          await request('GET', api + '/customers?' + query, undefined, 400);
        await request('GET', api + '/customers/not-an-id', undefined, 400);
        await request('GET', api + '/customers/000000000000000000000001', undefined, 404);
        await request('POST', api + '/customers', { name: 'Bad', phone: '123', unknown: 1 }, 400);
        await request('POST', api + '/customers', { name: null, phone: '123' }, 400);
        customer = one.items[0];
      },
    );
    await t.test('catalog, decimal prices and server calculator', async () => {
      category = await request('POST', api + '/material-categories', { name: 'Canvas' }, 201);
      material = await request(
        'POST',
        api + '/materials',
        {
          sku: 'MAT-1',
          name: 'Canvas',
          categoryId: category.id,
          unit: 'm2',
          defaultPurchasePrice: '50.00',
        },
        201,
      );
      service = await request(
        'POST',
        api + '/services',
        {
          code: 'INSTALL',
          name: 'Installation',
          unit: 'm2',
          defaultSalePrice: '50.00',
          defaultLaborCost: '20.00',
        },
        201,
      );
      catalog = await request(
        'POST',
        api + '/catalog-items',
        {
          code: 'CEILING',
          name: 'Ceiling with installation',
          unit: 'm2',
          salePrice: '200.00',
          calculationBasis: 'area',
          materials: [{ materialId: material.id, quantityPerUnit: '1' }],
          services: [{ serviceId: service.id, quantityPerUnit: '1' }],
        },
        201,
      );
      const result = await request(
        'POST',
        api + '/public/calculations',
        { items: [{ catalogItemId: catalog.id, areaM2: '20' }] },
        200,
        false,
      );
      assert.equal(result.totalAmount, '4000.00');
      assert.equal(result.preliminary, true);
      await request(
        'POST',
        api + '/public/calculations',
        { items: [{ catalogItemId: catalog.id, areaM2: '20' }], totalAmount: '1' },
        400,
        false,
      );
      await request(
        'POST',
        api + '/catalog-items',
        { code: 'BAD', name: 'Bad', unit: 'm2', salePrice: '-1', calculationBasis: 'area' },
        400,
      );
    });
    await t.test(
      'public lead, immutable computed snapshot, transactional idempotent conversion',
      async () => {
        const publicLead = await request(
          'POST',
          api + '/public/leads',
          {
            contactName: 'Customer',
            contactPhone: '+380222222222',
            calculation: { items: [{ catalogItemId: catalog.id, areaM2: '20' }] },
          },
          201,
          false,
        );
        assert.deepEqual(Object.keys(publicLead).sort(), ['id', 'status']);
        lead = await request('GET', api + '/leads/' + publicLead.id);
        assert.equal(lead.calculatorSnapshot.totalAmount, '4000.00');
        order = await request(
          'POST',
          api + '/leads/' + lead.id + '/convert',
          { city: 'Kyiv', streetAddress: 'Test street 1' },
          201,
        );
        const again = await request(
          'POST',
          api + '/leads/' + lead.id + '/convert',
          { city: 'Kyiv', streetAddress: 'Test street 1' },
          201,
        );
        assert.equal(order.id, again.id);
        assert.equal((await request('GET', api + '/leads/' + lead.id)).status, 'converted');
        await request('PATCH', api + '/leads/' + lead.id, { contactName: 'Changed' }, 409);
        await request('PATCH', api + '/orders/' + order.id, { stage: 'completed' }, 400);
        await request(
          'POST',
          api + '/orders/' + order.id + '/transitions',
          { toStage: 'completed' },
          400,
        );
      },
    );
    await t.test(
      'versioned measurements, computed polygon geometry and stage history',
      async () => {
        room = await request(
          'POST',
          api + '/orders/' + order.id + '/rooms',
          { name: 'Kitchen', roomType: 'kitchen' },
          201,
        );
        const input = {
          measuredAt: new Date().toISOString(),
          shapeType: 'rectangle',
          shrinkagePercent: '7',
          geometry: {
            vertices: [
              { x: 0, y: 0 },
              { x: 4000, y: 0 },
              { x: 4000, y: 5000 },
              { x: 0, y: 5000 },
            ],
          },
        };
        measurement = await request(
          'POST',
          api + '/rooms/' + room.id + '/measurements',
          input,
          201,
        );
        assert.equal(measurement.version, 1);
        assert.equal(measurement.areaM2, '20.0000');
        assert.equal(measurement.perimeterM, '18.0000');
        assert.equal(measurement.cuttingAreaM2, '17.2980');
        const second = await request(
          'POST',
          api + '/rooms/' + room.id + '/measurements',
          input,
          201,
        );
        assert.equal(second.version, 2);
        assert.equal(
          (
            await request(
              'GET',
              api + '/rooms/' + room.id + '/measurements?sortBy=version&sortOrder=asc&limit=1',
            )
          ).items[0].version,
          1,
        );
        await request(
          'POST',
          api + '/rooms/' + room.id + '/measurements',
          {
            ...input,
            geometry: {
              vertices: [
                { x: 0, y: 0 },
                { x: 4000, y: 5000 },
                { x: 4000, y: 0 },
                { x: 0, y: 5000 },
              ],
            },
          },
          400,
        );
        const changed = await request(
          'POST',
          api + '/orders/' + order.id + '/transitions',
          { toStage: 'measured' },
          201,
        );
        assert.equal(changed.stage, 'measured');
        const history = await request('GET', api + '/orders/' + order.id + '/stage-history');
        assert.equal(history.items[0].fromStage, 'new');
      },
    );
    await t.test(
      'estimate snapshots, decimal totals, item pagination and immutable acceptance',
      async () => {
        estimate = await request('POST', api + '/orders/' + order.id + '/estimates', {}, 201);
        estimate = await request(
          'POST',
          api + '/estimates/' + estimate.id + '/items',
          { catalogItemId: catalog.id, roomId: room.id, quantity: '20' },
          201,
        );
        assert.equal(estimate.totalAmount, '4000.00');
        assert.equal(estimate.estimatedCost, '1400.00');
        estimate = await request('PATCH', api + '/estimates/' + estimate.id, {
          discountAmount: '100',
        });
        assert.equal(estimate.totalAmount, '3900.00');
        await request('PATCH', api + '/catalog-items/' + catalog.id, { salePrice: '999.00' });
        assert.equal(
          (await request('GET', api + '/estimates/' + estimate.id)).totalAmount,
          '3900.00',
        );
        const items = await request(
          'GET',
          api + '/estimates/' + estimate.id + '/items?sortBy=lineTotal&limit=1',
        );
        assert.equal(items.meta.total, 1);
        assert.equal(items.items[0].unitPrice, '200.00');
        await request('POST', api + '/estimates/' + estimate.id + '/accept', {}, 201);
        await request('POST', api + '/estimates/' + estimate.id + '/accept', {}, 201);
        await request('PATCH', api + '/estimates/' + estimate.id, { discountAmount: '200' }, 400);
        await request(
          'POST',
          api + '/estimates/' + estimate.id + '/items',
          { catalogItemId: catalog.id, quantity: '1' },
          400,
        );
        await request(
          'POST',
          api + '/orders/' + order.id + '/transitions',
          { toStage: 'approved' },
          201,
        );
      },
    );
    await t.test('employees, team membership history and scheduled visits', async () => {
      employee = await request(
        'POST',
        api + '/employees',
        { name: 'Installer', phone: '+380333333333', position: 'installer' },
        201,
      );
      team = await request('POST', api + '/teams', { name: 'Team 1', leaderId: employee.id }, 201);
      const membership = await request(
        'POST',
        api + '/teams/' + team.id + '/members',
        { employeeId: employee.id, joinedAt: '2026-12-01T08:00:00Z' },
        201,
      );
      await request(
        'POST',
        api + '/teams/' + team.id + '/members',
        { employeeId: employee.id, joinedAt: '2026-12-01T08:00:00Z' },
        409,
      );
      await request(
        'POST',
        api + '/team-members/' + membership.id + '/leave',
        { leftAt: '2026-12-07T18:00:00Z' },
        201,
      );
      await request(
        'POST',
        api + '/teams/' + team.id + '/members',
        { employeeId: employee.id, joinedAt: '2026-12-08T08:00:00Z' },
        201,
      );
      assert.equal((await request('GET', api + '/teams/' + team.id + '/members')).meta.total, 2);
      appointment = await request(
        'POST',
        api + '/appointments',
        {
          orderId: order.id,
          type: 'installation',
          startsAt: '2026-12-10T08:00:00Z',
          endsAt: '2026-12-10T12:00:00Z',
          teamId: team.id,
        },
        201,
      );
      await request(
        'PATCH',
        api + '/appointments/' + appointment.id,
        { endsAt: '2026-12-09T00:00:00Z' },
        400,
      );
      assert.equal(
        (await request('GET', api + '/appointments?sortBy=startsAt&teamId=' + team.id)).meta.total,
        1,
      );
    });
    await t.test('work shifts and frozen labor rates', async () => {
      shift = await request(
        'POST',
        api + '/work-shifts',
        { employeeId: employee.id, startedAt: '2026-12-07T08:00:00Z' },
        201,
      );
      await request(
        'POST',
        api + '/work-shifts',
        { employeeId: employee.id, startedAt: '2026-12-07T09:00:00Z' },
        409,
      );
      await request(
        'POST',
        api + '/work-shifts/' + shift.id + '/close',
        { endedAt: '2026-12-07T07:00:00Z' },
        400,
      );
      await request(
        'POST',
        api + '/work-shifts/' + shift.id + '/close',
        { endedAt: '2026-12-07T18:00:00Z' },
        201,
      );
      const work = await request(
        'POST',
        api + '/work-logs',
        {
          employeeId: employee.id,
          orderId: order.id,
          appointmentId: appointment.id,
          serviceId: service.id,
          quantity: '3.25',
          performedAt: '2026-12-07T12:00:00Z',
        },
        201,
      );
      assert.equal(work.rateSnapshot, '20.00');
      assert.equal(work.amount, '65.00');
    });
    await t.test(
      'stock posting/reversal are atomic, idempotent and prevent concurrent overspending',
      async () => {
        warehouse = await request('POST', api + '/warehouses', { name: 'Main' }, 201);
        const data = (quantity) => ({
          warehouseId: warehouse.id,
          type: 'issue',
          orderId: order.id,
          items: [{ materialId: material.id, quantity, unitCost: '50' }],
        });
        receipt = await request(
          'POST',
          api + '/stock-movements',
          { ...data('10'), type: 'receipt' },
          201,
        );
        await request('POST', api + '/stock-movements/' + receipt.id + '/post', {}, 201);
        await request('POST', api + '/stock-movements/' + receipt.id + '/post', {}, 201);
        issue = await request('POST', api + '/stock-movements', data('6'), 201);
        await request('POST', api + '/stock-movements/' + issue.id + '/post', {}, 201);
        await request(
          'PATCH',
          api + '/stock-movements/' + issue.id,
          { notes: 'Change posted record' },
          409,
        );
        const a = await request('POST', api + '/stock-movements', data('3'), 201);
        const b = await request('POST', api + '/stock-movements', data('3'), 201);
        const results = await Promise.all(
          [a, b].map((doc) =>
            fetch(base + api + '/stock-movements/' + doc.id + '/post', {
              method: 'POST',
              headers: { Authorization: `Bearer ${token}` },
            }),
          ),
        );
        assert.deepEqual(results.map((response) => response.status).sort(), [201, 400]);
        const reversed = await request(
          'POST',
          api + '/stock-movements/' + issue.id + '/reverse',
          {},
          201,
        );
        const repeated = await request(
          'POST',
          api + '/stock-movements/' + issue.id + '/reverse',
          {},
          201,
        );
        assert.equal(reversed.id, repeated.id);
        assert.equal(
          (await request('GET', api + '/stock-balances?warehouseId=' + warehouse.id)).items[0]
            .quantity,
          '7',
        );
        await request('POST', api + '/stock-movements/' + receipt.id + '/reverse', {}, 400);
        assert.equal(
          (await request('GET', api + '/stock-movements/' + receipt.id)).status,
          'posted',
        );
        await request(
          'POST',
          api + '/warehouse-material-settings',
          { warehouseId: warehouse.id, materialId: material.id, minimumQuantity: '8' },
          201,
        );
        const low = await request('GET', api + '/reports/low-stock?sortBy=quantity');
        assert.equal(low.meta.total, 1);
        assert.equal(low.items[0].quantity, '7');
      },
    );
    await t.test(
      'multi-material stock failures roll back all writes and reversal documents',
      async () => {
        const second = await request(
          'POST',
          api + '/materials',
          {
            sku: 'MAT-2',
            name: 'Empty material',
            categoryId: category.id,
            unit: 'pcs',
            defaultPurchasePrice: '1',
          },
          201,
        );
        const movement = await request(
          'POST',
          api + '/stock-movements',
          {
            warehouseId: warehouse.id,
            type: 'issue',
            items: [
              { materialId: material.id, quantity: '1', unitCost: '50' },
              { materialId: second.id, quantity: '1', unitCost: '1' },
            ],
          },
          201,
        );
        await request('POST', api + '/stock-movements/' + movement.id + '/post', {}, 400);
        assert.equal(
          (await request('GET', api + '/stock-balances?materialId=' + material.id)).items[0]
            .quantity,
          '7',
        );
        assert.equal(
          (await request('GET', api + '/stock-movements/' + movement.id)).status,
          'draft',
        );
        assert.equal(
          await connection.model('StockMovement').countDocuments({ reversalOf: receipt.id }),
          0,
        );
      },
    );
    await t.test('production pins a measurement version and records completion', async () => {
      production = await request(
        'POST',
        api + '/production-jobs',
        {
          orderId: order.id,
          roomMeasurementId: measurement.id,
          materialId: material.id,
          plannedAreaM2: '20',
        },
        201,
      );
      await request(
        'POST',
        api + '/production-jobs/' + production.id + '/status',
        { status: 'cutting' },
        201,
      );
      await request(
        'POST',
        api + '/production-jobs/' + production.id + '/complete',
        { actualAreaM2: '21' },
        201,
      );
      await request('PATCH', api + '/production-jobs/' + production.id, { notes: 'Changed' }, 409);
    });
    await t.test('payments, refunds and derived paginated financial reports', async () => {
      payment = await request(
        'POST',
        api + '/payments',
        { orderId: order.id, amount: '1000', method: 'cash', status: 'completed' },
        201,
      );
      await request(
        'POST',
        api + '/payments',
        { orderId: order.id, type: 'refund', amount: '100', method: 'cash', status: 'completed' },
        201,
      );
      await request(
        'POST',
        api + '/payments',
        {
          orderId: order.id,
          type: 'refund',
          amount: '900.01',
          method: 'cash',
          status: 'completed',
        },
        400,
      );
      const balance = await request('GET', api + '/orders/' + order.id + '/payment-balance');
      assert.equal(balance.paidAmount, '900.00');
      assert.equal(balance.debtAmount, '3000.00');
      const debts = await request('GET', api + '/reports/debts?sortBy=debtAmount&limit=1');
      assert.equal(debts.items[0].debtAmount, '3000.00');
      assert.equal(debts.items[0].plannedMarginAmount, '2500.00');
      assert.equal((await request('GET', api + '/reports/dashboard')).newLeads, 0);
    });
    await t.test('public content enforces publication, pagination and sorting', async () => {
      await request(
        'POST',
        api + '/faq',
        { question: 'Private', answer: 'Hidden', sortOrder: 0 },
        201,
      );
      await request(
        'POST',
        api + '/faq',
        { question: 'Second', answer: 'Answer', sortOrder: 2, isPublished: true },
        201,
      );
      await request(
        'POST',
        api + '/faq',
        { question: 'First', answer: 'Answer', sortOrder: 1, isPublished: true },
        201,
      );
      const faq = await request(
        'GET',
        api + '/public/faq?sortBy=sortOrder&sortOrder=asc&limit=1',
        undefined,
        200,
        false,
      );
      assert.equal(faq.meta.total, 2);
      assert.equal(faq.items[0].question, 'First');
      await request('GET', api + '/public/faq?isPublished=false', undefined, 400, false);
      await request(
        'GET',
        api + '/public/media/000000000000000000000001/download',
        undefined,
        404,
        false,
      );
      await request(
        'POST',
        api + '/media',
        { mimeType: 'image/jpeg', sizeBytes: 100, originalName: 'photo.jpg' },
        503,
      );
    });
    await t.test(
      'file size contract accepts more than 1 MB and caps uploads at 20 MiB',
      async () => {
        await request(
          'POST',
          api + '/media',
          { mimeType: 'image/jpeg', sizeBytes: 2000000, originalName: 'large.jpg' },
          503,
        );
        await request(
          'POST',
          api + '/media',
          {
            mimeType: 'image/jpeg',
            sizeBytes: 20 * 1024 * 1024 + 1,
            originalName: 'too-large.jpg',
          },
          400,
        );
        await request(
          'POST',
          api + '/media',
          { mimeType: 'image/jpeg', sizeBytes: 0, originalName: 'empty.jpg' },
          400,
        );
      },
    );
    await t.test('role boundaries and immediate account deactivation', async () => {
      const user = await request(
        'POST',
        api + '/users',
        {
          email: 'installer@example.test',
          displayName: 'Installer',
          role: 'installer',
          password: 'installer-password-123',
        },
        201,
      );
      const login = await request(
        'POST',
        api + '/auth/login',
        { email: user.email, password: 'installer-password-123' },
        200,
        false,
      );
      const response = await fetch(base + api + '/users', {
        headers: { Authorization: `Bearer ${login.accessToken}` },
      });
      assert.equal(response.status, 403);
      await request('PATCH', api + '/users/' + user.id, { isActive: false });
      assert.equal(
        (
          await fetch(base + api + '/auth/me', {
            headers: { Authorization: `Bearer ${login.accessToken}` },
          })
        ).status,
        401,
      );
    });
    await t.test(
      'new estimate versions supersede atomically, decimal arithmetic avoids float errors',
      async () => {
        const versions = [];
        for (let index = 0; index < 2; index++) {
          const draft = await request('POST', api + '/orders/' + order.id + '/estimates', {}, 201);
          assert.equal(draft.version, index + 2);
          const updated = await request(
            'POST',
            api + '/estimates/' + draft.id + '/items',
            {
              name: 'Decimal test',
              unit: 'pcs',
              quantity: '3',
              unitPrice: '0.10',
              unitCost: '0.01',
            },
            201,
          );
          assert.equal(updated.totalAmount, '0.30');
          versions.push(draft);
        }
        const responses = await Promise.all(
          versions.map((version) =>
            fetch(base + api + '/estimates/' + version.id + '/accept', {
              method: 'POST',
              headers: { Authorization: `Bearer ${token}` },
            }),
          ),
        );
        assert.deepEqual(
          responses.map((response) => response.status),
          [201, 201],
        );
        assert.equal(
          await connection
            .model('Estimate')
            .countDocuments({ orderId: order.id, status: 'accepted' }),
          1,
        );
        assert.equal(
          (await request('GET', api + '/estimates/' + estimate.id)).status,
          'superseded',
        );
      },
    );
    await t.test('Swagger describes all API resources and list query parameters', async () => {
      const document = await request('GET', '/docs-json', undefined, 200, false);
      assert.ok(document.paths[api + '/stock-movements/{id}/post']);
      assert.ok(document.paths[api + '/public/calculations']);
      const parameters = document.paths[api + '/customers'].get.parameters.map(
        (parameter) => parameter.name,
      );
      for (const field of ['page', 'limit', 'sortBy', 'sortOrder'])
        assert.ok(parameters.includes(field));
      assert.ok(Object.keys(document.paths).length > 70);
      assert.equal(document.paths[api + '/auth/login'].post['x-public'], true);
      assert.deepEqual(document.paths[api + '/users'].get['x-roles'], ['admin']);
      assert.deepEqual(document.paths[api + '/materials'].get['x-roles'], [
        'admin',
        'manager',
        'warehouse',
      ]);
      for (const [path, item] of Object.entries(document.paths)) {
        for (const [method, operation] of Object.entries(item)) {
          if (!['get', 'post', 'patch', 'delete'].includes(method)) continue;
          assert.equal(
            typeof operation['x-public'],
            'boolean',
            `${method} ${path}: access metadata`,
          );
          for (const [status, response] of Object.entries(operation.responses)) {
            if (status.startsWith('2'))
              assert.ok(
                response.content?.['application/json']?.schema,
                `${method} ${path}: response schema`,
              );
          }
        }
      }
      const amount = document.components.schemas.CreatePaymentDto.properties.amount;
      assert.ok(new RegExp(amount.pattern).test('1250.50'));
      assert.ok(!new RegExp(amount.pattern).test('1250.500'));
      assert.equal(document.components.schemas.CreatePaymentDto.additionalProperties, false);
      assert.equal(document.components.schemas.CreateUserDto.properties.password.minLength, 12);
      const listParameters = document.paths[api + '/customers'].get.parameters;
      assert.equal(
        listParameters.find((parameter) => parameter.name === 'page').schema.type,
        'integer',
      );
      assert.equal(
        listParameters.find((parameter) => parameter.name === 'limit').schema.type,
        'integer',
      );
      assert.equal(
        listParameters.find((parameter) => parameter.name === 'sortBy').schema.type,
        'string',
      );
      assert.ok(document.paths[api + '/auth/login'].post.responses['401']);
      assert.equal(
        document.components.schemas.CreateMediaFileDto.properties.sizeBytes.maximum,
        20 * 1024 * 1024,
      );
    });
    await t.test(
      'every top-level list implements the pagination and sorting contract',
      async () => {
        const document = await request('GET', '/docs-json', undefined, 200, false);
        const paths = Object.entries(document.paths)
          .filter(
            ([path, operations]) =>
              !path.includes('{') &&
              operations.get?.parameters?.some((parameter) => parameter.name === 'limit'),
          )
          .map(([path]) => path);
        assert.ok(paths.length >= 30);
        for (const path of paths) {
          const result = await request('GET', path + '?page=1&limit=1');
          assert.ok(Array.isArray(result.items), path);
          assert.equal(result.meta.page, 1, path);
          assert.equal(result.meta.limit, 1, path);
          await request('GET', path + '?sortBy=__proto__', undefined, 400);
          await request('GET', path + '?limit=101', undefined, 400);
        }
      },
    );
    if (process.env.RUN_POSTMAN === '1') {
      await t.test('saved Postman contract collection', async () => {
        const { spawn } = require('node:child_process');
        await new Promise((resolve, reject) => {
          const child = spawn(
            'postman',
            [
              'collection',
              'run',
              'postman/collections/smoke.postman_collection.json',
              '--env-var',
              `baseUrl=${base}`,
              '--env-var',
              'email=admin@example.test',
              '--env-var',
              `password=${process.env.BOOTSTRAP_ADMIN_PASSWORD}`,
              '--no-report-events',
            ],
            { stdio: 'inherit' },
          );
          child.on('error', reject);
          child.on('exit', (code) =>
            code === 0 ? resolve() : reject(new Error(`Postman failed: ${code}`)),
          );
        });
      });
    }
    await t.test(
      'shared public and login rate limits include trailing slashes and case variants',
      async () => {
        await connection.db.collection('request_limits').deleteMany({});
        const now = Date.now;
        const fixed = now();
        Date.now = () => fixed;
        try {
          for (let i = 0; i < 60; i++)
            await request('GET', api + '/public/faq', undefined, 200, false);
          await request('GET', '/API/V1/PUBLIC/FAQ/', undefined, 429, false);
          for (let i = 0; i < 10; i++)
            await request(
              'POST',
              api + '/auth/login',
              { email: 'nobody@example.test', password: 'wrong' },
              401,
              false,
            );
          await request(
            'POST',
            '/API/V1/AUTH/LOGIN/',
            { email: 'nobody@example.test', password: 'wrong' },
            429,
            false,
          );
        } finally {
          Date.now = now;
        }
      },
    );
    await t.test(
      'Lambda HTTP API v2 cold and warm invocations preserve auth and pagination',
      async () => {
        const mongoose = require('mongoose');
        const existing = new Set(mongoose.connections);
        const { handler } = require('../../dist/lambda');
        const event = {
          version: '2.0',
          routeKey: '$default',
          rawPath: '/',
          rawQueryString: '',
          headers: { host: 'localhost' },
          requestContext: {
            http: {
              method: 'GET',
              path: '/',
              protocol: 'HTTP/1.1',
              sourceIp: '127.0.0.1',
              userAgent: 'integration',
            },
            requestId: 'test',
            stage: '$default',
          },
          isBase64Encoded: false,
        };
        try {
          const cold = await handler(event, { callbackWaitsForEmptyEventLoop: true }, () => {});
          assert.equal(cold.statusCode, 200);
          assert.deepEqual(JSON.parse(cold.body), { status: 'ok' });
          const path = api + '/customers';
          const warm = await handler(
            {
              ...event,
              rawPath: path,
              rawQueryString: 'page=1&limit=1&sortBy=name&sortOrder=asc',
              queryStringParameters: { page: '1', limit: '1', sortBy: 'name', sortOrder: 'asc' },
              headers: { host: 'localhost', authorization: `Bearer ${token}` },
              requestContext: {
                ...event.requestContext,
                http: { ...event.requestContext.http, path },
              },
            },
            { callbackWaitsForEmptyEventLoop: true },
            () => {},
          );
          assert.equal(warm.statusCode, 200);
          const result = JSON.parse(warm.body);
          assert.equal(result.meta.limit, 1);
          assert.equal(result.items.length, 1);
        } finally {
          await Promise.all(
            mongoose.connections
              .filter((connection) => !existing.has(connection))
              .map((connection) => connection.close()),
          );
        }
      },
    );
  } finally {
    if (app) await app.close();
    await mongo.stop();
  }
});
