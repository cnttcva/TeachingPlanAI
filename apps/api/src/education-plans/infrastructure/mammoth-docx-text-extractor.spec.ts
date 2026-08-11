import { Document, Packer, Paragraph, Table, TableCell, TableRow } from 'docx';

import type { EducationPlanDocumentSource } from '../application/document-text-extractor-port';
import { MammothDocxTextExtractor } from './mammoth-docx-text-extractor';

function cell(value: string): TableCell {
  return new TableCell({
    children: [new Paragraph(value)],
  });
}

function row(values: readonly string[]): TableRow {
  return new TableRow({
    children: values.map(cell),
  });
}

function createPl3Table(
  secondHeader: 'Bài học' | 'Chuyên đề',
  rows: readonly (readonly string[])[],
): Table {
  return new Table({
    rows: [
      row(['STT', secondHeader, 'Số tiết', 'Thời điểm', 'Thiết bị dạy học', 'Địa điểm dạy học']),
      ...rows.map((values) => row(values)),
    ],
  });
}

async function toSource(document: Document): Promise<EducationPlanDocumentSource> {
  const buffer = await Packer.toBuffer(document);
  const bytes = Uint8Array.from(buffer);

  return {
    fileName: 'ke-hoach-giao-duc.docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    size: bytes.byteLength,
    bytes,
  };
}

describe('MammothDocxTextExtractor PL III extraction', () => {
  it('extracts raw text and both official PL III tables', async () => {
    const document = new Document({
      sections: [
        {
          children: [
            new Paragraph('KẾ HOẠCH GIÁO DỤC CỦA GIÁO VIÊN'),
            new Paragraph('1. Phân phối chương trình'),
            createPl3Table('Bài học', [
              [
                '1',
                'Bài 1. Tìm kiếm thông tin số',
                '2',
                'Tuần 1',
                'Máy tính kết nối Internet',
                'Phòng học',
              ],
              ['2', 'Bài 2. Thực hành tìm kiếm', '2', 'Tuần 2', '', ''],
            ]),
            new Paragraph('2. Chuyên đề lựa chọn'),
            createPl3Table('Chuyên đề', [
              ['1', 'Chuyên đề thực hành số', '3', 'Tuần 10', 'Máy tính', 'Phòng học bộ môn'],
            ]),
            new Paragraph('II. Nhiệm vụ khác (nếu có):'),
            new Paragraph('Bồi dưỡng học sinh giỏi.'),
            new Paragraph('TỔ TRƯỞNG'),
          ],
        },
      ],
    });

    const extractor = new MammothDocxTextExtractor();
    const result = await extractor.extract(await toSource(document));

    expect(result.contentText).toContain('Bài 1. Tìm kiếm thông tin số');
    expect(result.contentText).toContain('Bồi dưỡng học sinh giỏi.');

    expect(result.structuredContent).toEqual({
      schemaVersion: 'PL3/v1',
      distribution: [
        {
          lessonName: 'Bài 1. Tìm kiếm thông tin số',
          periods: 2,
          timing: 'Tuần 1',
          teachingEquipment: 'Máy tính kết nối Internet',
          teachingLocation: 'Phòng học',
        },
        {
          lessonName: 'Bài 2. Thực hành tìm kiếm',
          periods: 2,
          timing: 'Tuần 2',
          teachingEquipment: '',
          teachingLocation: '',
        },
      ],
      electiveTopics: [
        {
          topicName: 'Chuyên đề thực hành số',
          periods: 3,
          timing: 'Tuần 10',
          teachingEquipment: 'Máy tính',
          teachingLocation: 'Phòng học bộ môn',
        },
      ],
      otherDuties: ['Bồi dưỡng học sinh giỏi.'],
    });
  });

  it('returns null structured content when no PL III table exists', async () => {
    const document = new Document({
      sections: [
        {
          children: [new Paragraph('Kế hoạch dạng văn bản thông thường.')],
        },
      ],
    });

    const extractor = new MammothDocxTextExtractor();
    const result = await extractor.extract(await toSource(document));

    expect(result.contentText).toContain('Kế hoạch dạng văn bản thông thường.');
    expect(result.structuredContent).toBeNull();
  });

  it('fails closed to null projection when a numbered PL III row has invalid periods', async () => {
    const document = new Document({
      sections: [
        {
          children: [
            new Paragraph('1. Phân phối chương trình'),
            createPl3Table('Bài học', [
              [
                '1',
                'Bài học có dữ liệu không chắc chắn',
                'hai tiết',
                'Tuần 1',
                'Máy tính',
                'Phòng học',
              ],
            ]),
          ],
        },
      ],
    });

    const extractor = new MammothDocxTextExtractor();
    const result = await extractor.extract(await toSource(document));

    expect(result.contentText).toContain('Bài học có dữ liệu không chắc chắn');
    expect(result.structuredContent).toBeNull();
  });

  it('ignores unrelated Word tables', async () => {
    const unrelatedTable = new Table({
      rows: [row(['TRƯỜNG', 'THCS Chu Văn An']), row(['TỔ', 'Toán - Tin'])],
    });

    const document = new Document({
      sections: [
        {
          children: [
            unrelatedTable,
            new Paragraph('1. Phân phối chương trình'),
            createPl3Table('Bài học', [['1', 'Bài học hợp lệ', '1', 'Tuần 1', '', 'Lớp học']]),
          ],
        },
      ],
    });

    const extractor = new MammothDocxTextExtractor();
    const result = await extractor.extract(await toSource(document));

    expect(result.structuredContent?.distribution).toHaveLength(1);
    expect(result.structuredContent?.distribution[0]?.lessonName).toBe('Bài học hợp lệ');
  });
});
