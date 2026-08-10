import assert from 'node:assert/strict';
import test from 'node:test';

import { hasDigitalInteractionEvidenceAnchor } from './retrieve-thcs-candidates.js';

test('face-to-face exchange with paper evidence is not digital interaction evidence', () => {
  assert.equal(
    hasDigitalInteractionEvidenceAnchor(
      'Học sinh trao đổi trực tiếp trong nhóm và viết câu trả lời bằng bút lên phiếu giấy.',
    ),
    false,
  );
});

test('exchange through an online platform is digital interaction evidence', () => {
  assert.equal(
    hasDigitalInteractionEvidenceAnchor(
      'Học sinh trao đổi với các bạn qua nền tảng trực tuyến và gửi tin nhắn phản hồi.',
    ),
    true,
  );
});

test('generic exchange alone is not sufficient digital interaction evidence', () => {
  assert.equal(
    hasDigitalInteractionEvidenceAnchor('Học sinh trao đổi nội dung bài học trong nhóm.'),
    false,
  );
});
