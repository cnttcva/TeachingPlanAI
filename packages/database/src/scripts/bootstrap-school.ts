import { Buffer } from 'node:buffer';

import { hashPasswordWithScrypt } from '@teaching-plan-ai/security';

import { createDatabaseClient } from '../client.js';
import { bootstrapSchool } from '../queries/onboarding/bootstrap-school.js';
import { loadDatabaseConnectionString } from './database-environment.js';

const supportedRoleCodes = new Set([
  'SCHOOL_PRINCIPAL',
  'SCHOOL_VICE_PRINCIPAL',
  'SUBJECT_GROUP_LEADER',
  'TEACHER',
  'SCHOOL_SYSTEM_ADMIN',
]);

function readRequiredEnvironment(name: string): string {
  const value = process.env[name];

  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`${name} is required.`);
  }

  return value;
}

function readTrimmedEnvironment(name: string, maximumLength: number): string {
  const value = readRequiredEnvironment(name).trim();

  if (value.length === 0 || value.length > maximumLength) {
    throw new Error(`${name} must contain between 1 and ${maximumLength} characters.`);
  }

  return value;
}

function readRoleCodes(): readonly string[] {
  const values = readRequiredEnvironment('BOOTSTRAP_ADMIN_ROLE_CODES')
    .split(',')
    .map((value) => value.trim())
    .filter((value) => value.length > 0);
  const unique = [...new Set(values)];

  if (unique.length === 0 || unique.length !== values.length) {
    throw new Error('BOOTSTRAP_ADMIN_ROLE_CODES must contain unique role codes.');
  }

  for (const roleCode of unique) {
    if (!supportedRoleCodes.has(roleCode)) {
      throw new Error(`Unsupported bootstrap role code: ${roleCode}`);
    }
  }

  if (!unique.includes('SCHOOL_SYSTEM_ADMIN')) {
    throw new Error('BOOTSTRAP_ADMIN_ROLE_CODES must include SCHOOL_SYSTEM_ADMIN.');
  }

  return unique;
}

async function main(): Promise<void> {
  const connectionString = loadDatabaseConnectionString();
  const schoolCode = readTrimmedEnvironment('BOOTSTRAP_SCHOOL_CODE', 64);
  const schoolName = readTrimmedEnvironment('BOOTSTRAP_SCHOOL_NAME', 255);
  const adminDisplayName = readTrimmedEnvironment('BOOTSTRAP_ADMIN_DISPLAY_NAME', 255);
  const adminEmail = readTrimmedEnvironment('BOOTSTRAP_ADMIN_EMAIL', 320).toLowerCase();
  const adminPassword = readRequiredEnvironment('BOOTSTRAP_ADMIN_PASSWORD');
  const adminRoleCodes = readRoleCodes();
  const confirmation = readRequiredEnvironment('BOOTSTRAP_CONFIRM_SCHOOL_CODE');

  if (!/^[A-Z][A-Z0-9_]{0,63}$/.test(schoolCode)) {
    throw new Error('BOOTSTRAP_SCHOOL_CODE must use uppercase letters, digits, and underscores.');
  }

  if (schoolCode === 'DEV_SCHOOL') {
    throw new Error('DEV_SCHOOL is reserved for Development and cannot be bootstrapped as real data.');
  }

  if (confirmation !== schoolCode) {
    throw new Error('BOOTSTRAP_CONFIRM_SCHOOL_CODE must exactly match BOOTSTRAP_SCHOOL_CODE.');
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) {
    throw new Error('BOOTSTRAP_ADMIN_EMAIL is not a valid email address.');
  }

  const passwordBytes = Buffer.byteLength(adminPassword, 'utf8');

  if (passwordBytes < 8 || passwordBytes > 1_024) {
    throw new Error('BOOTSTRAP_ADMIN_PASSWORD must contain between 8 and 1024 UTF-8 bytes.');
  }

  const targetUrl = new URL(connectionString);

  if (targetUrl.protocol !== 'postgresql:' && targetUrl.protocol !== 'postgres:') {
    throw new Error('DATABASE_URL must use PostgreSQL.');
  }

  const databaseName = decodeURIComponent(targetUrl.pathname.replace(/^\/+/, ''));

  if (databaseName.length === 0) {
    throw new Error('DATABASE_URL must identify a database name.');
  }

  const passwordHash = await hashPasswordWithScrypt(adminPassword);
  const client = createDatabaseClient({ connectionString, maxConnections: 1 });

  console.log('=== SCHOOL BOOTSTRAP CONFIRMED ===');
  console.log(`DATABASE_HOST                = ${targetUrl.hostname}`);
  console.log(`DATABASE_NAME                = ${databaseName}`);
  console.log(`SCHOOL_CODE                  = ${schoolCode}`);
  console.log(`SCHOOL_NAME                  = ${schoolName}`);
  console.log(`ADMIN_EMAIL                  = ${adminEmail}`);
  console.log(`ADMIN_DISPLAY_NAME           = ${adminDisplayName}`);
  console.log(`ADMIN_ROLE_CODES             = ${adminRoleCodes.join(',')}`);
  console.log('PASSWORD_OR_HASH_LOGGED      = NO');

  try {
    const result = await bootstrapSchool(client.database, {
      schoolCode,
      schoolName,
      adminEmail,
      adminDisplayName,
      adminPasswordHash: passwordHash,
      adminRoleCodes,
      now: new Date(),
    });

    if (result.status !== 'CREATED') {
      throw new Error(`School bootstrap refused: ${result.status}.`);
    }

    console.log(`SCHOOL_UNIT_ID               = ${result.schoolUnitId}`);
    console.log(`ADMIN_USER_ID                = ${result.userId}`);
    console.log(`ADMIN_MEMBERSHIP_ID          = ${result.schoolUnitMembershipId}`);
    console.log('PASS: school bootstrap transaction committed.');
  } finally {
    await client.close();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`School bootstrap failed: ${message}`);
  process.exitCode = 1;
});
