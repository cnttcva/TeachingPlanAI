import type { CurrentContext } from '@teaching-plan-ai/contracts';

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasString(record: UnknownRecord, key: string): boolean {
  return typeof record[key] === 'string';
}

function hasActiveStatus(record: UnknownRecord): boolean {
  return record['status'] === 'ACTIVE';
}

export function isCurrentContext(value: unknown): value is CurrentContext {
  if (!isRecord(value)) {
    return false;
  }

  const schoolUnit = value['schoolUnit'];
  const user = value['user'];
  const membership = value['membership'];
  const roles = value['roles'];

  if (!isRecord(schoolUnit) || !isRecord(user) || !isRecord(membership) || !Array.isArray(roles)) {
    return false;
  }

  const schoolUnitIsValid =
    hasString(schoolUnit, 'id') &&
    hasString(schoolUnit, 'code') &&
    hasString(schoolUnit, 'name') &&
    hasActiveStatus(schoolUnit);

  const userIsValid =
    hasString(user, 'id') &&
    hasString(user, 'email') &&
    hasString(user, 'displayName') &&
    hasActiveStatus(user);

  const membershipJoinedAt = membership['joinedAt'];

  const membershipIsValid =
    hasString(membership, 'id') &&
    hasActiveStatus(membership) &&
    typeof membershipJoinedAt === 'string' &&
    !Number.isNaN(Date.parse(membershipJoinedAt));

  const rolesAreValid = roles.every((role) => {
    return (
      isRecord(role) &&
      hasString(role, 'id') &&
      hasString(role, 'code') &&
      hasString(role, 'name') &&
      hasActiveStatus(role)
    );
  });

  return schoolUnitIsValid && userIsValid && membershipIsValid && rolesAreValid;
}
