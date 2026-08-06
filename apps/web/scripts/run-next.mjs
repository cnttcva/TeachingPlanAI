import { spawn } from 'node:child_process';
import { loadEnvFile } from 'node:process';
import { fileURLToPath } from 'node:url';

import { parseWebEnvironment } from '@teaching-plan-ai/configuration';

const supportedModes = new Set(['dev', 'build', 'start']);

const mode = process.argv[2];

if (!mode || !supportedModes.has(mode)) {
  throw new Error('Web runner mode must be dev, build, or start.');
}

const webRoot = fileURLToPath(new URL('../', import.meta.url));

const defaultEnvironmentPath = fileURLToPath(new URL('../../../.env', import.meta.url));

const environmentPath = process.env.TPAI_ENV_FILE?.trim() || defaultEnvironmentPath;

try {
  loadEnvFile(environmentPath);
} catch {
  throw new Error('Unable to load the Web environment file.');
}

/**
 * Next.js yêu cầu:
 * - next dev: development
 * - next build và next start: production
 *
 * Không truyền NODE_ENV=development từ .env vào production build.
 */
const nextNodeEnvironment = mode === 'dev' ? 'development' : 'production';

const environment = parseWebEnvironment({
  ...process.env,
  NODE_ENV: nextNodeEnvironment,
});

const nextCliPath = fileURLToPath(new URL('../node_modules/next/dist/bin/next', import.meta.url));

const nextArguments = [mode];

if (mode === 'dev') {
  nextArguments.push('--hostname', '127.0.0.1');
}

if (mode === 'dev' || mode === 'start') {
  nextArguments.push('--port', String(environment.WEB_PORT));
}

const child = spawn(process.execPath, [nextCliPath, ...nextArguments], {
  cwd: webRoot,
  stdio: 'inherit',
  env: {
    ...process.env,
    NODE_ENV: nextNodeEnvironment,
    PORT: String(environment.WEB_PORT),
    NEXT_PUBLIC_API_BASE_URL: environment.NEXT_PUBLIC_API_BASE_URL,
  },
});

child.on('error', () => {
  process.stderr.write('[FATAL] Unable to start the Web application.\n');

  process.exitCode = 1;
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }

  process.exitCode = code ?? 1;
});
