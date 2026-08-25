import assert from 'node:assert/strict';
import test from 'node:test';

import { educationPlanDigitalCompetencyAssignments } from '../../schema/planning/education-plan-digital-competency-assignment.js';
import { educationPlans } from '../../schema/planning/education-plan.js';
import { deleteDraftEducationPlan } from './delete-education-plan.js';

type DeleteDatabase = Parameters<typeof deleteDraftEducationPlan>[0];

const input = {
  id: '11111111-1111-4111-8111-111111111111',
  schoolUnitId: '22222222-2222-4222-8222-222222222222',
  ownerMembershipId: '33333333-3333-4333-8333-333333333333',
};

interface HarnessOptions {
  readonly eligible?: boolean;
  readonly parentDeleteError?: Error;
  readonly parentDeleteReturnsEmpty?: boolean;
}

function createHarness(options: HarnessOptions = {}) {
  const events: string[] = [];

  const transaction = {
    select: () => ({
      from: (table: unknown) => {
        assert.equal(table, educationPlans);

        return {
          where: () => ({
            limit: () => ({
              for: (lockMode: string) => {
                events.push(`lock:${lockMode}`);

                return Promise.resolve(options.eligible === false ? [] : [{ id: input.id }]);
              },
            }),
          }),
        };
      },
    }),

    delete: (table: unknown) => {
      if (table === educationPlanDigitalCompetencyAssignments) {
        return {
          where: () => {
            events.push('delete-assignments');
            return Promise.resolve([]);
          },
        };
      }

      if (table === educationPlans) {
        return {
          where: () => ({
            returning: () => {
              events.push('delete-plan');

              if (options.parentDeleteError !== undefined) {
                return Promise.reject(options.parentDeleteError);
              }

              if (options.parentDeleteReturnsEmpty === true) {
                return Promise.resolve([]);
              }

              return Promise.resolve([{ id: input.id }]);
            },
          }),
        };
      }

      throw new Error('Unexpected table passed to transaction.delete().');
    },
  };

  const database = {
    transaction: async (callback: (currentTransaction: typeof transaction) => Promise<unknown>) => {
      events.push('transaction-begin');

      try {
        const result = await callback(transaction);
        events.push('transaction-commit');
        return result;
      } catch (error) {
        events.push('transaction-rollback');
        throw error;
      }
    },
  } as unknown as DeleteDatabase;

  return {
    database,
    events,
  };
}

test('deletes digital competency assignments before deleting an eligible standalone DRAFT', async () => {
  const harness = createHarness();

  assert.equal(await deleteDraftEducationPlan(harness.database, input), true);

  assert.deepEqual(harness.events, [
    'transaction-begin',
    'lock:update',
    'delete-assignments',
    'delete-plan',
    'transaction-commit',
  ]);
});

test('does not delete dependents when the owner-scoped standalone DRAFT is not eligible', async () => {
  const harness = createHarness({
    eligible: false,
  });

  assert.equal(await deleteDraftEducationPlan(harness.database, input), false);

  assert.deepEqual(harness.events, ['transaction-begin', 'lock:update', 'transaction-commit']);
});

test('propagates a remaining foreign-key blocker so the transaction rolls back dependent cleanup', async () => {
  const harness = createHarness({
    parentDeleteError: new Error('remaining RESTRICT blocker'),
  });

  await assert.rejects(
    () => deleteDraftEducationPlan(harness.database, input),
    /remaining RESTRICT blocker/,
  );

  assert.deepEqual(harness.events, [
    'transaction-begin',
    'lock:update',
    'delete-assignments',
    'delete-plan',
    'transaction-rollback',
  ]);
});

test('fails closed if the locked eligible DRAFT unexpectedly is not deleted', async () => {
  const harness = createHarness({
    parentDeleteReturnsEmpty: true,
  });

  await assert.rejects(
    () => deleteDraftEducationPlan(harness.database, input),
    /changed while its delete transaction held the row lock/,
  );

  assert.deepEqual(harness.events, [
    'transaction-begin',
    'lock:update',
    'delete-assignments',
    'delete-plan',
    'transaction-rollback',
  ]);
});
