import assert from 'node:assert/strict';
import test from 'node:test';

import { createPl1RelevantFingerprint } from './resolve-subject-group-plan-conflict.js';

function createContent(options: {
  readonly periods?: number;
  readonly timing?: string;
  readonly teachingEquipment?: string;
  readonly teachingLocation?: string;
  readonly otherDuties?: readonly string[];
} = {}) {
  return {
    schemaVersion: 'PL3/v1' as const,
    distribution: [
      {
        lessonName: 'Bài 1',
        periods: options.periods ?? 2,
        timing: options.timing ?? 'Tuần 1 (Tiết 1, 2)',
        teachingEquipment: options.teachingEquipment ?? 'Máy tính',
        teachingLocation: options.teachingLocation ?? 'Phòng học',
      },
    ],
    electiveTopics: [],
    otherDuties: options.otherDuties ?? ['Bồi dưỡng học sinh giỏi'],
  };
}

test('PL I fingerprint ignores PL III equipment, timing, location and other-duty differences', () => {
  const baseline = createContent();

  const operationalVariation = createContent({
    timing: 'Tuần 2 (Tiết 3, 4)',
    teachingEquipment: 'Máy chiếu',
    teachingLocation: 'Phòng Tin học',
    otherDuties: ['Phụ đạo học sinh'],
  });

  assert.equal(
    createPl1RelevantFingerprint(baseline),
    createPl1RelevantFingerprint(operationalVariation),
  );
});

test('PL I fingerprint detects a lesson-period difference', () => {
  const baseline = createContent();
  const differentPeriods = createContent({
    periods: 3,
  });

  assert.notEqual(
    createPl1RelevantFingerprint(baseline),
    createPl1RelevantFingerprint(differentPeriods),
  );
});