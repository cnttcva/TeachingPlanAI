import { hashPasswordWithScrypt, verifyPasswordWithScrypt } from '@teaching-plan-ai/security';
import { eq } from 'drizzle-orm';

import { userCredentials } from '../../schema/identity-access/user-credential.js';
import { users } from '../../schema/identity-access/user.js';
import type { DatabaseSeeder } from '../types.js';
import { developmentCurrentContextSeed } from './development-current-context-seeder.js';

export const developmentAuthenticationSeeder: DatabaseSeeder = {
  name: 'identity_access.development_authentication',

  async run({ database, secrets }) {
    await database.transaction(async (transaction) => {
      const developmentUsers = await transaction
        .select({ id: users.id, status: users.status })
        .from(users)
        .where(eq(users.email, developmentCurrentContextSeed.user.email));

      if (developmentUsers.length !== 1) {
        throw new Error(
          `Development authentication requires exactly one user for ${developmentCurrentContextSeed.user.email}; found ${developmentUsers.length}.`,
        );
      }

      const [developmentUser] = developmentUsers;

      if (!developmentUser || developmentUser.status !== 'ACTIVE') {
        throw new Error('Development authentication user is not ACTIVE.');
      }

      const persistedCredentials = await transaction
        .select({
          id: userCredentials.id,
          passwordHash: userCredentials.passwordHash,
          passwordAlgorithm: userCredentials.passwordAlgorithm,
          status: userCredentials.status,
        })
        .from(userCredentials)
        .where(eq(userCredentials.userId, developmentUser.id));

      if (persistedCredentials.length > 1) {
        throw new Error(
          `Development user has ${persistedCredentials.length} credentials; expected at most one.`,
        );
      }

      const [existingCredential] = persistedCredentials;

      if (existingCredential) {
        if (
          existingCredential.passwordAlgorithm !== 'SCRYPT' ||
          existingCredential.status !== 'ACTIVE'
        ) {
          throw new Error('Existing Development credential is not an ACTIVE SCRYPT credential.');
        }

        const passwordMatches = await verifyPasswordWithScrypt(
          secrets.developmentAdminPassword,
          existingCredential.passwordHash,
        );

        if (!passwordMatches) {
          throw new Error(
            'Configured Development admin password does not match the persisted credential. Explicit password rotation is required.',
          );
        }

        return;
      }

      const passwordHash = await hashPasswordWithScrypt(secrets.developmentAdminPassword);
      const passwordChangedAt = new Date();

      await transaction.insert(userCredentials).values({
        userId: developmentUser.id,
        passwordHash,
        passwordAlgorithm: 'SCRYPT',
        status: 'ACTIVE',
        passwordChangedAt,
      });

      const createdCredentials = await transaction
        .select({
          id: userCredentials.id,
          passwordHash: userCredentials.passwordHash,
          passwordAlgorithm: userCredentials.passwordAlgorithm,
          status: userCredentials.status,
          passwordChangedAt: userCredentials.passwordChangedAt,
        })
        .from(userCredentials)
        .where(eq(userCredentials.userId, developmentUser.id));

      if (createdCredentials.length !== 1) {
        throw new Error(
          `Development credential seed expected exactly one credential; found ${createdCredentials.length}.`,
        );
      }

      const [createdCredential] = createdCredentials;

      if (
        !createdCredential ||
        createdCredential.passwordAlgorithm !== 'SCRYPT' ||
        createdCredential.status !== 'ACTIVE' ||
        createdCredential.passwordChangedAt.getTime() !== passwordChangedAt.getTime()
      ) {
        throw new Error('Development credential was not persisted with the expected metadata.');
      }

      const passwordMatches = await verifyPasswordWithScrypt(
        secrets.developmentAdminPassword,
        createdCredential.passwordHash,
      );

      if (!passwordMatches) {
        throw new Error('Development credential verification failed after insert.');
      }
    });
  },
};
