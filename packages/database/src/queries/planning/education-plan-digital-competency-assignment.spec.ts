import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { resolveEducationPlanDigitalCompetencyAssignmentPlanRevision } from './education-plan-digital-competency-assignment.js';

describe('resolveEducationPlanDigitalCompetencyAssignmentPlanRevision', () => {
  it('uses the current revision for a DRAFT plan', () => {
    assert.equal(
      resolveEducationPlanDigitalCompetencyAssignmentPlanRevision('DRAFT', 7),
      7,
    );
  });

  it('uses the immediately preceding decision revision for a FINALIZED plan', () => {
    assert.equal(
      resolveEducationPlanDigitalCompetencyAssignmentPlanRevision('FINALIZED', 8),
      7,
    );
  });

  it('fails closed when a FINALIZED plan has no valid preceding decision revision', () => {
    assert.throws(
      () => resolveEducationPlanDigitalCompetencyAssignmentPlanRevision('FINALIZED', 1),
      /cannot precede its decision revision/,
    );
  });

  it('rejects invalid technical revisions', () => {
    for (const revision of [0, -1, Number.NaN, Number.POSITIVE_INFINITY, 1.5]) {
      assert.throws(
        () => resolveEducationPlanDigitalCompetencyAssignmentPlanRevision('DRAFT', revision),
        /positive safe integer/,
      );
    }
  });
});
