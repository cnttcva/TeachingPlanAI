import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  resolveEducationPlanDigitalCompetencyAssignmentGradeProfile,
  resolveEducationPlanDigitalCompetencyAssignmentPlanRevision,
} from './education-plan-digital-competency-assignment.js';

describe('resolveEducationPlanDigitalCompetencyAssignmentPlanRevision', () => {
  it('uses the current revision for a DRAFT plan', () => {
    assert.equal(resolveEducationPlanDigitalCompetencyAssignmentPlanRevision('DRAFT', 7), 7);
  });

  it('uses the immediately preceding decision revision for a FINALIZED plan', () => {
    assert.equal(resolveEducationPlanDigitalCompetencyAssignmentPlanRevision('FINALIZED', 8), 7);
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

describe('resolveEducationPlanDigitalCompetencyAssignmentGradeProfile', () => {
  it('maps grades 6-7 to the canonical 6-7 / TC1 profile', () => {
    for (const gradeLevel of [6, 7]) {
      assert.deepEqual(resolveEducationPlanDigitalCompetencyAssignmentGradeProfile(gradeLevel), {
        gradeBand: '6-7',
        proficiencyLevel: 'TC1',
      });
    }
  });

  it('maps grades 8-9 to the canonical 8-9 / TC2 profile', () => {
    for (const gradeLevel of [8, 9]) {
      assert.deepEqual(resolveEducationPlanDigitalCompetencyAssignmentGradeProfile(gradeLevel), {
        gradeBand: '8-9',
        proficiencyLevel: 'TC2',
      });
    }
  });

  it('fails closed outside the canonical THCS grade range', () => {
    for (const gradeLevel of [5, 10, 6.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      assert.equal(resolveEducationPlanDigitalCompetencyAssignmentGradeProfile(gradeLevel), null);
    }
  });
});
