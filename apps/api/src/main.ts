import { parseApiEnvironment } from '@teaching-plan-ai/configuration';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const environment = parseApiEnvironment(process.env);

  const app = await NestFactory.create(AppModule);

  app.enableShutdownHooks();

  await app.listen(environment.API_PORT);
}

void bootstrap().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'API bootstrap failed.';

  process.stderr.write(`[FATAL] ${message}\n`);
  process.exitCode = 1;
});
