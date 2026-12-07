const { MongoMemoryReplSet } = require('mongodb-memory-server');
const { SwaggerModule, DocumentBuilder } = require('@nestjs/swagger');
const { writeFileSync } = require('node:fs');

(async () => {
  const mongo = await MongoMemoryReplSet.create({
    replSet: { count: 1 },
    binary: { version: '8.0.16' },
  });
  process.env.MONGODB_URI = mongo.getUri('stelyapro_openapi');
  process.env.JWT_SECRET = 'openapi-export-only-not-a-deployment-secret';
  delete process.env.BOOTSTRAP_ADMIN_EMAIL;
  delete process.env.BOOTSTRAP_ADMIN_PASSWORD;
  const { createApp } = require('../dist/app');
  let app;
  try {
    app = await createApp({ logger: false });
    await app.init();
    const config = new DocumentBuilder()
      .setTitle('StelyaPro API')
      .setDescription('StelyaPro REST API')
      .setVersion('0.1.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, config);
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
