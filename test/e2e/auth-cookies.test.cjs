const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { MongoMemoryReplSet } = require('mongodb-memory-server');

// Every credential and session in this suite belongs to its temporary replica set.
test('cookie access/refresh authentication', { timeout: 300000 }, async (t) => {
  const mongo = await MongoMemoryReplSet.create({
    replSet: { count: 1 },
    binary: { version: '8.0.16' },
  });
  Object.assign(process.env, {
    NODE_ENV: 'test',
    MONGODB_URI: mongo.getUri('cookie_auth_test'),
    JWT_SECRET: 'cookie-auth-test-only-secret-with-at-least-32-characters',
    BOOTSTRAP_ADMIN_EMAIL: 'admin@example.test',
    BOOTSTRAP_ADMIN_PASSWORD: 'cookie-admin-password-123',
    AUTH_COOKIE_SECURE: 'false',
    AUTH_COOKIE_SAME_SITE: 'lax',
    AUTH_COOKIE_DOMAIN: '',
    AUTH_ACCESS_TTL_SECONDS: '900',
    AUTH_REFRESH_TTL_SECONDS: '2592000',
    CORS_ORIGINS: 'https://erp.example.test',
    S3_BUCKET: '',
  });
  const { createApp } = require('../../dist/app');
  const { getConnectionToken } = require('@nestjs/mongoose');
  const { JwtService } = require('@nestjs/jwt');
  let app;
  try {
    app = await createApp({ logger: ['error'] });
    await app.listen(0, '127.0.0.1');
    const base = await app.getUrl(),
      connection = app.get(getConnectionToken()),
      jwt = app.get(JwtService);
    const sessions = connection.model('AuthSession'),
      credentials = connection.model('RefreshCredential');
    function cookieValues(response) {
      return Object.fromEntries(
        response.headers.getSetCookie().map((value) => {
          const pair = value.split(';')[0],
            index = pair.indexOf('=');
          return [pair.slice(0, index), decodeURIComponent(pair.slice(index + 1))];
        }),
      );
    }
    async function request(
      path,
      {
        method = 'GET',
        cookies,
        bearer,
        origin = base,
        csrf = false,
        body,
        headers: extra = {},
      } = {},
    ) {
      const headers = { ...extra };
      if (origin !== null) headers.Origin = origin;
      if (csrf) headers['X-CSRF-Protection'] = '1';
      if (cookies)
        headers.Cookie = Object.entries(cookies)
          .map(([key, value]) => key + '=' + encodeURIComponent(value))
          .join('; ');
      if (bearer !== undefined) headers.Authorization = bearer;
      if (body !== undefined) headers['Content-Type'] = 'application/json';
      const response = await fetch(base + '/api/v1' + path, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      return {
        status: response.status,
        body: await response.json(),
        cookies: cookieValues(response),
        headers: response.headers,
      };
    }
    async function login(email = 'admin@example.test', password = 'cookie-admin-password-123') {
      const result = await request('/auth/login', { method: 'POST', body: { email, password } });
      assert.equal(result.status, 200, JSON.stringify(result.body));
      return result;
    }
    function assertCleared(result) {
      assert.equal(result.cookies.AccessToken, '');
      assert.equal(result.cookies.RefreshToken, '');
      for (const value of result.headers.getSetCookie())
        assert.match(value, /Expires=Thu, 01 Jan 1970/i);
      assert.ok(result.headers.getSetCookie().some((value) => value.includes('Path=/api/v1;')));
      assert.ok(
        result.headers.getSetCookie().some((value) => value.includes('Path=/api/v1/auth;')),
      );
    }

    await t.test(
      'login sets two HttpOnly cookies and never returns raw refresh token',
      async () => {
        const pair = await login();
        assert.equal(pair.cookies.AccessToken, pair.body.accessToken);
        assert.ok(pair.cookies.RefreshToken);
        assert.equal(pair.body.refreshToken, undefined);
        assert.ok(!JSON.stringify(pair.body).includes(pair.cookies.RefreshToken));
        assert.equal(pair.body.expiresIn, 900);
        assert.ok(pair.body.refreshExpiresIn <= 2592000);
        const values = pair.headers.getSetCookie();
        assert.equal(values.length, 2);
        for (const value of values) {
          assert.match(value, /HttpOnly/);
          assert.match(value, /SameSite=Lax/);
          assert.doesNotMatch(value, /; Secure/);
          assert.doesNotMatch(value, /Domain=/);
        }
        assert.match(
          values.find((value) => value.startsWith('AccessToken=')),
          /Max-Age=900; Path=\/api\/v1;/,
        );
        assert.match(
          values.find((value) => value.startsWith('RefreshToken=')),
          /Path=\/api\/v1\/auth;/,
        );
        assert.equal(pair.headers.get('cache-control'), 'no-store');
        const payload = jwt.decode(pair.cookies.AccessToken);
        assert.equal(payload.type, 'access');
        assert.ok(payload.sid);
        assert.ok(payload.jti);
      },
    );
    await t.test(
      'cookie access and Bearer both work; explicit invalid header does not fall back',
      async () => {
        const pair = await login();
        assert.equal((await request('/auth/me', { cookies: pair.cookies })).body.role, 'admin');
        assert.equal((await request('/users', { cookies: pair.cookies })).status, 200);
        assert.equal(
          (await request('/auth/me', { bearer: 'Bearer ' + pair.body.accessToken })).status,
          200,
        );
        assert.equal(
          (await request('/auth/me', { cookies: pair.cookies, bearer: 'Bearer invalid' })).status,
          401,
        );
        assert.equal(
          (await request('/auth/me', { cookies: pair.cookies, bearer: 'Basic invalid' })).status,
          401,
        );
        assert.equal(
          (await request('/auth/me', { cookies: { accesstoken: pair.cookies.AccessToken } }))
            .status,
          401,
        );
        assert.equal(
          (await request('/auth/me', { cookies: { RefreshToken: pair.cookies.RefreshToken } }))
            .status,
          401,
        );
        assert.equal(
          (await request('/auth/me', { cookies: { AccessToken: pair.cookies.RefreshToken } }))
            .status,
          401,
        );
        const invalid = await request('/auth/refresh', {
          method: 'POST',
          cookies: { RefreshToken: pair.body.accessToken },
        });
        assert.equal(invalid.status, 401);
        assertCleared(invalid);
        assert.equal((await request('/auth/me', { cookies: pair.cookies })).status, 200);
      },
    );
    await t.test(
      'expired access refreshes without re-login, rotates both tokens and keeps absolute session expiry',
      async () => {
        const pair = await login(),
          payload = jwt.decode(pair.cookies.AccessToken);
        const expired = await jwt.signAsync(
          { sub: payload.sub, sid: payload.sid, type: 'access' },
          { expiresIn: -1 },
        );
        const before = await sessions.findById(payload.sid);
        assert.equal(
          (await request('/auth/me', { cookies: { ...pair.cookies, AccessToken: expired } }))
            .status,
          401,
        );
        const refreshed = await request('/auth/refresh', {
          method: 'POST',
          cookies: { ...pair.cookies, AccessToken: expired },
        });
        assert.equal(refreshed.status, 200, JSON.stringify(refreshed.body));
        assert.notEqual(refreshed.cookies.AccessToken, pair.cookies.AccessToken);
        assert.notEqual(refreshed.cookies.RefreshToken, pair.cookies.RefreshToken);
        assert.equal(refreshed.body.refreshToken, undefined);
        assert.equal((await request('/auth/me', { cookies: refreshed.cookies })).status, 200);
        assert.equal(
          (await sessions.findById(payload.sid)).expiresAt.getTime(),
          before.expiresAt.getTime(),
        );
        const stored = await credentials
          .find({ sessionId: payload.sid })
          .select('+tokenHash')
          .lean();
        assert.equal(stored.length, 2);
        assert.equal(stored.filter((row) => row.usedAt).length, 1);
        for (const row of stored) {
          assert.match(row.tokenHash, /^[a-f\d]{64}$/);
          assert.ok(!JSON.stringify(row).includes(pair.cookies.RefreshToken));
        }
        const replay = await request('/auth/refresh', { method: 'POST', cookies: pair.cookies });
        assert.equal(replay.status, 401);
        assertCleared(replay);
        assert.ok((await sessions.findById(payload.sid)).revokedAt);
        assert.equal((await request('/auth/me', { cookies: refreshed.cookies })).status, 401);
        assert.equal(
          (await request('/auth/refresh', { method: 'POST', cookies: refreshed.cookies })).status,
          401,
        );
      },
    );
    await t.test('concurrent refresh detects reuse and commits revocation', async () => {
      const pair = await login(),
        sid = jwt.decode(pair.cookies.AccessToken).sid;
      const results = await Promise.all(
        [1, 2].map(() => request('/auth/refresh', { method: 'POST', cookies: pair.cookies })),
      );
      assert.deepEqual(results.map((result) => result.status).sort(), [200, 401]);
      const winner = results.find((result) => result.status === 200);
      assert.ok((await sessions.findById(sid)).revokedAt);
      assert.equal((await request('/auth/me', { cookies: winner.cookies })).status, 401);
    });
    await t.test(
      'logout revokes access and refresh, clears the correct cookie paths and is idempotent',
      async () => {
        const pair = await login();
        const result = await request('/auth/logout', { method: 'POST', cookies: pair.cookies });
        assert.equal(result.status, 200);
        assert.equal(result.body.message, 'Logged out');
        assertCleared(result);
        assert.equal(result.headers.get('cache-control'), 'no-store');
        assert.equal(
          (await request('/auth/me', { bearer: 'Bearer ' + pair.body.accessToken })).status,
          401,
        );
        assert.equal(
          (await request('/auth/refresh', { method: 'POST', cookies: pair.cookies })).status,
          401,
        );
        assert.equal(
          (await request('/auth/logout', { method: 'POST', cookies: pair.cookies })).status,
          200,
        );
        assert.equal((await request('/auth/logout', { method: 'POST' })).status, 200);
      },
    );
    await t.test(
      'logout works with expired signed access and preserves other devices',
      async () => {
        const a = await login(),
          b = await login(),
          payload = jwt.decode(a.cookies.AccessToken);
        const expired = await jwt.signAsync(
          { sub: payload.sub, sid: payload.sid, type: 'access' },
          { expiresIn: -1 },
        );
        assert.equal(
          (await request('/auth/logout', { method: 'POST', cookies: { AccessToken: expired } }))
            .status,
          200,
        );
        assert.equal(
          (await request('/auth/refresh', { method: 'POST', cookies: a.cookies })).status,
          401,
        );
        assert.equal((await request('/auth/me', { cookies: b.cookies })).status, 200);
        assert.equal(
          (
            await request('/auth/logout', {
              method: 'POST',
              bearer: 'Bearer ' + b.body.accessToken,
            })
          ).status,
          200,
        );
        assert.equal((await request('/auth/me', { cookies: b.cookies })).status, 401);
      },
    );
    await t.test(
      'unknown refresh secret cannot revoke a family; expired sessions and wrong token types fail',
      async () => {
        const pair = await login(),
          payload = jwt.decode(pair.cookies.AccessToken);
        assert.equal(
          (
            await request('/auth/refresh', {
              method: 'POST',
              cookies: { RefreshToken: 'j:' + JSON.stringify({ toString: 1 }) },
            })
          ).status,
          401,
        );
        const unknown = payload.sid + '.' + randomBytes(32).toString('base64url');
        assert.equal(
          (await request('/auth/refresh', { method: 'POST', cookies: { RefreshToken: unknown } }))
            .status,
          401,
        );
        assert.equal((await request('/auth/me', { cookies: pair.cookies })).status, 200);
        const wrongType = await jwt.signAsync(
          { sub: payload.sub, sid: payload.sid, type: 'refresh' },
          { expiresIn: 900 },
        );
        assert.equal(
          (await request('/auth/me', { cookies: { AccessToken: wrongType } })).status,
          401,
        );
        await sessions.updateOne(
          { _id: payload.sid },
          { $set: { expiresAt: new Date(Date.now() - 1000) } },
        );
        assert.equal((await request('/auth/me', { cookies: pair.cookies })).status, 401);
        assert.equal(
          (await request('/auth/refresh', { method: 'POST', cookies: pair.cookies })).status,
          401,
        );
      },
    );
    // This suite intentionally creates several login sessions; reset only its temporary rate limits.
    await connection.db.collection('request_limits').deleteMany({});
    await t.test(
      'password change and deactivate/reactivate invalidate all previous sessions; roles stay dynamic',
      async () => {
        const admin = await login();
        const created = await request('/users', {
          method: 'POST',
          bearer: 'Bearer ' + admin.body.accessToken,
          body: {
            email: 'worker@example.test',
            displayName: 'Worker',
            role: 'manager',
            password: 'old-worker-password-123',
          },
        });
        assert.equal(created.status, 201);
        const userId = created.body.id;
        const old = await login('worker@example.test', 'old-worker-password-123');
        const updated = await request('/users/' + userId, {
          method: 'PATCH',
          bearer: 'Bearer ' + admin.body.accessToken,
          body: { password: 'new-worker-password-123' },
        });
        assert.equal(updated.status, 200);
        assert.equal(updated.body.authVersion, undefined);
        assert.equal((await request('/auth/me', { cookies: old.cookies })).status, 401);
        assert.equal(
          (await request('/auth/refresh', { method: 'POST', cookies: old.cookies })).status,
          401,
        );
        const fresh = await login('worker@example.test', 'new-worker-password-123');
        await request('/users/' + userId, {
          method: 'PATCH',
          bearer: 'Bearer ' + admin.body.accessToken,
          body: { role: 'warehouse' },
        });
        assert.equal(
          (await request('/auth/me', { cookies: fresh.cookies })).body.role,
          'warehouse',
        );
        await request('/users/' + userId, {
          method: 'PATCH',
          bearer: 'Bearer ' + admin.body.accessToken,
          body: { isActive: false },
        });
        await request('/users/' + userId, {
          method: 'PATCH',
          bearer: 'Bearer ' + admin.body.accessToken,
          body: { isActive: true },
        });
        assert.equal((await request('/auth/me', { cookies: fresh.cookies })).status, 401);
        assert.equal(
          (await request('/auth/refresh', { method: 'POST', cookies: fresh.cookies })).status,
          401,
        );
        const newest = await login('worker@example.test', 'new-worker-password-123');
        assert.equal((await request('/auth/me', { cookies: newest.cookies })).status, 200);
        const users = await request('/users', { bearer: 'Bearer ' + admin.body.accessToken });
        assert.ok(!JSON.stringify(users.body).includes('authVersion'));
      },
    );
    await t.test(
      'credentialed CORS and Origin checks prevent cookie CSRF while allowing explicit non-browser clients',
      async () => {
        const pair = await login();
        const allowed = await request('/auth/refresh', {
          method: 'POST',
          origin: 'https://erp.example.test',
          cookies: pair.cookies,
        });
        assert.equal(allowed.status, 200);
        assert.equal(
          allowed.headers.get('access-control-allow-origin'),
          'https://erp.example.test',
        );
        assert.equal(allowed.headers.get('access-control-allow-credentials'), 'true');
        for (const path of ['/auth/login', '/auth/refresh', '/auth/logout']) {
          const result = await request(path, {
            method: 'POST',
            origin: 'https://evil.example.test',
            cookies: allowed.cookies,
            body: path.endsWith('login')
              ? { email: 'admin@example.test', password: 'cookie-admin-password-123' }
              : undefined,
          });
          assert.equal(result.status, 403);
          assert.equal(result.headers.getSetCookie().length, 0);
        }
        assert.equal((await request('/auth/me', { cookies: allowed.cookies })).status, 200);
        assert.equal(
          (
            await request('/customers', {
              method: 'POST',
              origin: 'https://evil.example.test',
              cookies: allowed.cookies,
              body: { name: 'Bad', phone: '123' },
            })
          ).status,
          403,
        );
        assert.equal(
          (
            await request('/customers', {
              method: 'POST',
              origin: null,
              cookies: allowed.cookies,
              body: { name: 'Bad', phone: '123' },
            })
          ).status,
          403,
        );
        assert.equal(
          (
            await request('/customers', {
              method: 'POST',
              origin: null,
              csrf: true,
              cookies: allowed.cookies,
              body: { name: 'Good', phone: '123' },
            })
          ).status,
          201,
        );
        assert.equal(
          (
            await request('/auth/logout', {
              method: 'POST',
              origin: null,
              csrf: true,
              cookies: allowed.cookies,
            })
          ).status,
          200,
        );
        assert.equal(
          (
            await request('/auth/login', {
              method: 'POST',
              origin: null,
              headers: { 'Sec-Fetch-Site': 'cross-site' },
              body: { email: 'admin@example.test', password: 'cookie-admin-password-123' },
            })
          ).status,
          403,
        );
      },
    );
    await connection.db.collection('request_limits').deleteMany({});
    await t.test('refresh and logout have separate shared rate limits', async () => {
      const pair = await login();
      for (let i = 0; i < 60; i++)
        assert.equal((await request('/auth/refresh', { method: 'POST' })).status, 401);
      assert.equal((await request('/auth/refresh', { method: 'POST' })).status, 429);
      assert.equal(
        (await request('/auth/logout', { method: 'POST', cookies: pair.cookies })).status,
        200,
      );
    });
    await t.test(
      'production cookie configuration uses Secure/SameSite=None and matching clear attributes',
      async () => {
        const { authConfig } = require('../../dist/modules/auth/auth.config');
        process.env.NODE_ENV = 'production';
        process.env.AUTH_COOKIE_SECURE = 'true';
        process.env.AUTH_COOKIE_SAME_SITE = 'none';
        process.env.AUTH_COOKIE_DOMAIN = '.example.test';
        let production;
        try {
          production = await createApp({ logger: false });
          await production.listen(0, '127.0.0.1');
          const productionBase = await production.getUrl();
          const response = await fetch(productionBase + '/api/v1/auth/login', {
            method: 'POST',
            headers: { Origin: 'https://erp.example.test', 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: 'admin@example.test',
              password: 'cookie-admin-password-123',
            }),
          });
          assert.equal(response.status, 200);
          for (const cookie of response.headers.getSetCookie()) {
            assert.match(cookie, /; Secure/);
            assert.match(cookie, /HttpOnly/);
            assert.match(cookie, /SameSite=None/);
            assert.match(cookie, /Domain=\.example.test/);
          }
          const logout = await fetch(productionBase + '/api/v1/auth/logout', {
            method: 'POST',
            headers: { Origin: 'https://erp.example.test' },
          });
          for (const cookie of logout.headers.getSetCookie()) {
            assert.match(cookie, /; Secure/);
            assert.match(cookie, /SameSite=None/);
            assert.match(cookie, /Domain=\.example.test/);
          }
          process.env.AUTH_COOKIE_SECURE = 'false';
          assert.throws(authConfig, /Secure/);
          process.env.AUTH_COOKIE_SECURE = 'true';
          process.env.CORS_ORIGINS = '*';
          assert.throws(authConfig, /origins/);
        } finally {
          if (production) await production.close();
          process.env.NODE_ENV = 'test';
          process.env.AUTH_COOKIE_SECURE = 'false';
          process.env.AUTH_COOKIE_SAME_SITE = 'lax';
          process.env.AUTH_COOKIE_DOMAIN = '';
          process.env.CORS_ORIGINS = 'https://erp.example.test';
        }
      },
    );
    await t.test(
      'Lambda API Gateway v2 transports both Set-Cookie values and authenticates event cookies',
      async () => {
        await connection.db.collection('request_limits').deleteMany({});
        const mongoose = require('mongoose');
        const existing = new Set(mongoose.connections);
        const { handler } = require('../../dist/lambda');
        const makeEvent = (path, method, body, cookies = []) => ({
          version: '2.0',
          routeKey: '$default',
          rawPath: path,
          rawQueryString: '',
          cookies,
          headers: {
            host: 'localhost',
            ...(body ? { 'content-type': 'application/json' } : {}),
            ...(cookies.length && method === 'POST' ? { 'x-csrf-protection': '1' } : {}),
          },
          body: body ? JSON.stringify(body) : undefined,
          requestContext: {
            http: {
              method,
              path,
              protocol: 'HTTP/1.1',
              sourceIp: '127.0.0.1',
              userAgent: 'cookie-test',
            },
            requestId: 'cookie-test',
            stage: '$default',
          },
          isBase64Encoded: false,
        });
        try {
          const response = await handler(
            makeEvent('/api/v1/auth/login', 'POST', {
              email: 'admin@example.test',
              password: 'cookie-admin-password-123',
            }),
            { callbackWaitsForEmptyEventLoop: true },
            () => {},
          );
          assert.equal(response.statusCode, 200);
          assert.equal(response.cookies.length, 2);
          const eventCookies = response.cookies.map((value) => value.split(';')[0]);
          const me = await handler(
            makeEvent('/api/v1/auth/me', 'GET', undefined, eventCookies),
            { callbackWaitsForEmptyEventLoop: true },
            () => {},
          );
          assert.equal(me.statusCode, 200);
          assert.equal(JSON.parse(me.body).role, 'admin');
          const refreshed = await handler(
            makeEvent('/api/v1/auth/refresh', 'POST', undefined, eventCookies),
            { callbackWaitsForEmptyEventLoop: true },
            () => {},
          );
          assert.equal(refreshed.statusCode, 200);
          assert.equal(refreshed.cookies.length, 2);
          const freshCookies = refreshed.cookies.map((value) => value.split(';')[0]);
          assert.notDeepEqual(freshCookies, eventCookies);
          const logout = await handler(
            makeEvent('/api/v1/auth/logout', 'POST', undefined, freshCookies),
            { callbackWaitsForEmptyEventLoop: true },
            () => {},
          );
          assert.equal(logout.statusCode, 200);
          assert.equal(logout.cookies.length, 2);
          const denied = await handler(
            makeEvent('/api/v1/auth/me', 'GET', undefined, freshCookies),
            { callbackWaitsForEmptyEventLoop: true },
            () => {},
          );
          assert.equal(denied.statusCode, 401);
        } finally {
          await Promise.all(
            mongoose.connections.filter((item) => !existing.has(item)).map((item) => item.close()),
          );
        }
      },
    );
  } finally {
    if (app) await app.close();
    await mongo.stop();
  }
});
