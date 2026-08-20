import assert from 'node:assert/strict';
import test from 'node:test';

import {
  getNextEducationPlanVersion,
  isEducationPlanRevisionSourceSnapshotCurrent,
} from './education-plan-revision-workflow.js';

const finalizedAt = new Date('2026-08-20T08:00:00.000Z');

test('revision source snapshot accepts only the same finalized row snapshot', () => {
  assert.equal(
    isEducationPlanRevisionSourceSnapshotCurrent(
      {
        status: 'FINALIZED',
        revision: 7,
        finalizedAt,
      },
      {
        sourcePlanRevision: 7,
        sourceFinalizedAt: new Date(finalizedAt),
      },
    ),
    true,
  );
});

test('revision source snapshot rejects changed revision, status, or finalized timestamp', () => {
  for (const source of [
    { status: 'FINALIZED' as const, revision: 8, finalizedAt },
    { status: 'DRAFT' as const, revision: 7, finalizedAt: null },
    {
      status: 'FINALIZED' as const,
      revision: 7,
      finalizedAt: new Date('2026-08-20T08:00:01.000Z'),
    },
  ]) {
    assert.equal(
      isEducationPlanRevisionSourceSnapshotCurrent(source, {
        sourcePlanRevision: 7,
        sourceFinalizedAt: finalizedAt,
      }),
      false,
    );
  }
});

test('next plan version is separate from the technical row revision', () => {
  assert.equal(getNextEducationPlanVersion(1), 2);
  assert.equal(getNextEducationPlanVersion(7), 8);
});

test('invalid plan versions fail closed', () => {
  for (const value of [0, -1, 1.5, Number.NaN, Number.MAX_SAFE_INTEGER]) {
    assert.throws(() => getNextEducationPlanVersion(value));
  }
});
