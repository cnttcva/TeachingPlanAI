import { parseWebEnvironment } from '@teaching-plan-ai/configuration';
import type { NextConfig } from 'next';
import { loadEnvFile } from 'node:process';
import { fileURLToPath } from 'node:url';

const defaultEnvironmentPath = fileURLToPath(new URL('../../.env', import.meta.url));

const environmentPath = process.env.TPAI_ENV_FILE?.trim() || defaultEnvironmentPath;

try {
  loadEnvFile(environmentPath);
} catch {
  throw new Error('Unable to load the Web environment file.');
}

const environment = parseWebEnvironment(process.env);

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_API_BASE_URL: environment.NEXT_PUBLIC_API_BASE_URL,
  },
};

export default nextConfig;
