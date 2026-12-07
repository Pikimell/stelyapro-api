import serverlessExpress from '@codegenie/serverless-express';
import type { Handler } from 'aws-lambda';
import { createApp } from './app';

async function bootstrap(): Promise<Handler> {
  const app = await createApp();
  await app.init();
  return serverlessExpress({ app: app.getHttpAdapter().getInstance() });
}

let server: Promise<Handler> | undefined;

export const handler: Handler = async (event, context, callback) => {
  context.callbackWaitsForEmptyEventLoop = false;
  server ??= bootstrap().catch((error: unknown) => {
    server = undefined;
    throw error;
  });
  return (await server)(event, context, callback);
};
