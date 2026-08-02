import { parseWorkerEnvironment } from '@teaching-plan-ai/configuration';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const environment = parseWorkerEnvironment(process.env);

  const app = await NestFactory.create(AppModule);

  await app.listen(environment.WORKER_PORT);
}

void bootstrap().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Worker bootstrap failed.';

  process.stderr.write(`[FATAL] ${message}\n`);
  process.exitCode = 1;
});
