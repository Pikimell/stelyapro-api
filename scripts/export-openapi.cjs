const { MongoMemoryReplSet } = require('mongodb-memory-server');
const { writeFileSync } = require('node:fs');

(async () => {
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
  process.env.CORS_ORIGINS = '';
  process.env.MONGODB_URI = mongo.getUri('stelyapro_openapi');
  process.env.JWT_SECRET = 'openapi-export-only-not-a-deployment-secret';
  process.env.BOOTSTRAP_ADMIN_EMAIL = '';
  process.env.BOOTSTRAP_ADMIN_PASSWORD = '';
  const { createApp } = require('../dist/app');
  let app;
  try {
    app = await createApp({ logger: false });
    await app.init();
    const { createOpenApiDocument } = require('../dist/config/openapi.config');
    const document = createOpenApiDocument(app);
    writeFileSync('docs/openapi.json', JSON.stringify(document, null, 2) + '\n');
    console.log(`Exported ${Object.keys(document.paths).length} OpenAPI paths`);
  } finally {
    if (app) await app.close();
    await mongo.stop();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
