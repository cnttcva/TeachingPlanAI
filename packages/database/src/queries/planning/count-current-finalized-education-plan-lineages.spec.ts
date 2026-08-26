import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { countCurrentFinalizedEducationPlanLineages } from './count-current-finalized-education-plan-lineages.js';

describe('countCurrentFinalizedEducationPlanLineages', () => {
  it('returns zero when the school has no finalized plans', () => {
    assert.equal(countCurrentFinalizedEducationPlanLineages([]), 0);
  });

  it('counts independent finalized plan lineages separately', () => {
    assert.equal(
      countCurrentFinalizedEducationPlanLineages([
        { id: 'plan-a-v1', previousPlanId: null },
        { id: 'plan-b-v1', previousPlanId: null },
      ]),
      2,
    );
  });

  it('counts only the newest finalized row in a finalized revision chain', () => {
    assert.equal(
      countCurrentFinalizedEducationPlanLineages([
        { id: 'plan-a-v1', previousPlanId: null },
        { id: 'plan-a-v2', previousPlanId: 'plan-a-v1' },
        { id: 'plan-a-v3', previousPlanId: 'plan-a-v2' },
      ]),
      1,
    );
  });

  it('keeps a finalized row counted when its newer DRAFT revision is absent from finalized rows', () => {
    assert.equal(
      countCurrentFinalizedEducationPlanLineages([
        { id: 'plan-a-v1', previousPlanId: null },
      ]),
      1,
    );
  });

  it('counts terminal finalized rows across multiple revision lineages', () => {
    assert.equal(
      countCurrentFinalizedEducationPlanLineages([
        { id: 'plan-a-v1', previousPlanId: null },
        { id: 'plan-a-v2', previousPlanId: 'plan-a-v1' },
        { id: 'plan-b-v1', previousPlanId: null },
      ]),
      2,
    );
  });
});
