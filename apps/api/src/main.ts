import { parseApiEnvironment } from '@teaching-plan-ai/configuration';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';
import { API_LISTEN_HOST, resolveApiListenPort } from './runtime/api-listen-options';

async function bootstrap(): Promise<void> {
  const environment = parseApiEnvironment(process.env);
  const listenPort = resolveApiListenPort(environment);

  const app = await NestFactory.create(AppModule);

  app.enableShutdownHooks();

  await app.listen(listenPort, API_LISTEN_HOST);
}

void bootstrap().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'API bootstrap failed.';

  process.stderr.write(`[FATAL] ${message}\n`);
  process.exitCode = 1;
});
