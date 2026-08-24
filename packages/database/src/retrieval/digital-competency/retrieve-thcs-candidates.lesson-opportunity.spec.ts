import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  buildThcsDigitalCompetencyRelationCorpus,
  findThcsDigitalCompetencyRelationTriggerMatches,
} from './retrieve-thcs-candidates.js';

describe('THCS Digital Competency lesson-opportunity relation evidence', () => {
  it('normalizes only the canonical content supplied for relation matching', () => {
    assert.equal(
      buildThcsDigitalCompetencyRelationCorpus('  Học sinh TÌM KIẾM thông tin số.  '),
      'hoc sinh tim kiem thong tin so',
    );
  });

  it('matches a trigger that is present in canonical YCCD content', () => {
    assert.deepEqual(
      findThcsDigitalCompetencyRelationTriggerMatches(
        'Học sinh tìm kiếm thông tin số và đánh giá nguồn.',
        ['tìm kiếm', 'chia sẻ'],
      ),
      ['tìm kiếm'],
    );
  });

  it('does not manufacture relation evidence from text outside canonical content', () => {
    const canonicalRequirement = 'Học sinh trình bày kết quả bằng phiếu giấy.';
    const infrastructureNote = 'Nhà trường có Internet để tìm kiếm thông tin.';

    assert.deepEqual(
      findThcsDigitalCompetencyRelationTriggerMatches(canonicalRequirement, ['tìm kiếm']),
      [],
    );

    assert.deepEqual(
      findThcsDigitalCompetencyRelationTriggerMatches(
        `${canonicalRequirement} ${infrastructureNote}`,
        ['tìm kiếm'],
      ),
      ['tìm kiếm'],
    );
  });
});
