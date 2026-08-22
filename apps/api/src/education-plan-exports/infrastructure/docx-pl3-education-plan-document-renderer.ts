import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  PageOrientation,
  Paragraph,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from 'docx';

import type { EducationPlanDocumentRenderer } from '../application/education-plan-document-renderer-port';
import type {
  Pl3EducationPlanApprovedAiEducationIntegration,
  Pl3EducationPlanApprovedDigitalIntegration,
  Pl3EducationPlanDistributionItem,
  Pl3EducationPlanDocument,
  Pl3EducationPlanElectiveTopicItem,
} from '../application/pl3-education-plan-document';

const FONT_FAMILY = 'Times New Roman';
const BODY_FONT_SIZE = 26;
const SMALL_FONT_SIZE = 24;
const TITLE_FONT_SIZE = 28;

type ParagraphAlignment = (typeof AlignmentType)[keyof typeof AlignmentType];

const noBorders = {
  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
} as const;

function textRun(
  text: string,
  options: {
    readonly bold?: boolean | undefined;
    readonly italics?: boolean | undefined;
    readonly size?: number | undefined;
    readonly break?: number | undefined;
  } = {},
): TextRun {
  return new TextRun({
    text,
    font: FONT_FAMILY,
    size: options.size ?? BODY_FONT_SIZE,
    bold: options.bold ?? false,
    italics: options.italics ?? false,
    ...(options.break === undefined ? {} : { break: options.break }),
  });
}

function paragraph(
  text: string,
  options: {
    readonly alignment?: ParagraphAlignment;
    readonly bold?: boolean | undefined;
    readonly italics?: boolean | undefined;
    readonly size?: number | undefined;
    readonly before?: number;
    readonly after?: number;
    readonly pageBreakBefore?: boolean | undefined;
  } = {},
): Paragraph {
  return new Paragraph({
    alignment: options.alignment ?? AlignmentType.LEFT,
    pageBreakBefore: options.pageBreakBefore ?? false,
    spacing: {
      before: options.before ?? 0,
      after: options.after ?? 0,
    },
    children: [
      textRun(text, {
        bold: options.bold,
        italics: options.italics,
        size: options.size,
      }),
    ],
  });
}

function multilineParagraph(
  lines: readonly string[],
  options: {
    readonly alignment?: ParagraphAlignment;
    readonly bold?: boolean | undefined;
    readonly size?: number | undefined;
  } = {},
): Paragraph {
  const children: TextRun[] = [];

  lines.forEach((line, index) => {
    children.push(
      textRun(line, {
        bold: options.bold,
        size: options.size,
        break: index === 0 ? undefined : 1,
      }),
    );
  });

  return new Paragraph({
    alignment: options.alignment ?? AlignmentType.CENTER,
    spacing: {
      before: 0,
      after: 0,
    },
    children,
  });
}

function tableCell(
  lines: readonly string[],
  widthPercent: number,
  options: {
    readonly alignment?: ParagraphAlignment;
    readonly bold?: boolean | undefined;
  } = {},
): TableCell {
  return new TableCell({
    width: {
      size: widthPercent,
      type: WidthType.PERCENTAGE,
    },
    verticalAlign: VerticalAlign.CENTER,
    margins: {
      top: 80,
      bottom: 80,
      left: 80,
      right: 80,
    },
    children: [
      multilineParagraph(lines, {
        alignment: options.alignment ?? AlignmentType.CENTER,
        bold: options.bold ?? false,
        size: SMALL_FONT_SIZE,
      }),
    ],
  });
}

function createDistributionHeader(label: string): TableRow {
  return new TableRow({
    tableHeader: true,
    children: [
      tableCell(['STT'], 6, { bold: true }),
      tableCell([label, '(1)'], 25, { bold: true }),
      tableCell(['Số tiết', '(2)'], 9, { bold: true }),
      tableCell(['Thời điểm', '(3)'], 17, { bold: true }),
      tableCell(['Thiết bị dạy học', '(4)'], 23, { bold: true }),
      tableCell(['Địa điểm dạy học', '(5)'], 20, { bold: true }),
    ],
  });
}

function createDistributionRow(index: number, item: Pl3EducationPlanDistributionItem): TableRow {
  return new TableRow({
    children: [
      tableCell([String(index)], 6),
      tableCell([item.lessonName], 25, { alignment: AlignmentType.LEFT }),
      tableCell([String(item.periods)], 9),
      tableCell([item.timing], 17, { alignment: AlignmentType.LEFT }),
      tableCell([item.teachingEquipment], 23, { alignment: AlignmentType.LEFT }),
      tableCell([item.teachingLocation], 20, { alignment: AlignmentType.LEFT }),
    ],
  });
}

function createElectiveTopicRow(index: number, item: Pl3EducationPlanElectiveTopicItem): TableRow {
  return new TableRow({
    children: [
      tableCell([String(index)], 6),
      tableCell([item.topicName], 25, { alignment: AlignmentType.LEFT }),
      tableCell([String(item.periods)], 9),
      tableCell([item.timing], 17, { alignment: AlignmentType.LEFT }),
      tableCell([item.teachingEquipment], 23, { alignment: AlignmentType.LEFT }),
      tableCell([item.teachingLocation], 20, { alignment: AlignmentType.LEFT }),
    ],
  });
}

function blankDataRow(): TableRow {
  return new TableRow({
    children: [
      tableCell([''], 6),
      tableCell([''], 25),
      tableCell([''], 9),
      tableCell([''], 17),
      tableCell([''], 23),
      tableCell([''], 20),
    ],
  });
}

function createDistributionTable(document: Pl3EducationPlanDocument): Table {
  const rows = document.distribution.map((item, index) => createDistributionRow(index + 1, item));

  return new Table({
    width: {
      size: 100,
      type: WidthType.PERCENTAGE,
    },
    layout: TableLayoutType.FIXED,
    rows: [createDistributionHeader('Bài học'), ...(rows.length > 0 ? rows : [blankDataRow()])],
  });
}

function createElectiveTopicsTable(document: Pl3EducationPlanDocument): Table {
  const rows = document.electiveTopics.map((item, index) =>
    createElectiveTopicRow(index + 1, item),
  );

  return new Table({
    width: {
      size: 100,
      type: WidthType.PERCENTAGE,
    },
    layout: TableLayoutType.FIXED,
    rows: [createDistributionHeader('Chuyên đề'), ...(rows.length > 0 ? rows : [blankDataRow()])],
  });
}

function createInstitutionHeader(document: Pl3EducationPlanDocument): Table {
  return new Table({
    width: {
      size: 100,
      type: WidthType.PERCENTAGE,
    },
    borders: noBorders,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: {
              size: 48,
              type: WidthType.PERCENTAGE,
            },
            borders: noBorders,
            children: [
              paragraph('TRƯỜNG: ' + document.schoolName, { bold: true }),
              paragraph('TỔ: ' + document.subjectGroupName, { bold: true }),
              paragraph('Họ và tên giáo viên: ' + document.teacherName),
            ],
          }),
          new TableCell({
            width: {
              size: 52,
              type: WidthType.PERCENTAGE,
            },
            borders: noBorders,
            children: [
              paragraph('CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', {
                alignment: AlignmentType.CENTER,
                bold: true,
              }),
              paragraph('Độc lập - Tự do - Hạnh phúc', {
                alignment: AlignmentType.CENTER,
                bold: true,
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

function createSignatureTable(document: Pl3EducationPlanDocument): Table {
  return new Table({
    width: {
      size: 100,
      type: WidthType.PERCENTAGE,
    },
    borders: noBorders,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: {
              size: 50,
              type: WidthType.PERCENTAGE,
            },
            borders: noBorders,
            children: [
              paragraph('TỔ TRƯỞNG', {
                alignment: AlignmentType.CENTER,
                bold: true,
              }),
              paragraph('(Ký và ghi rõ họ tên)', {
                alignment: AlignmentType.CENTER,
                italics: true,
              }),
            ],
          }),
          new TableCell({
            width: {
              size: 50,
              type: WidthType.PERCENTAGE,
            },
            borders: noBorders,
            children: [
              paragraph(
                document.signingPlace +
                  (document.signingPlace.trim().length > 0 ? ', ' : '') +
                  document.signingDateText,
                {
                  alignment: AlignmentType.CENTER,
                  italics: true,
                },
              ),
              paragraph('GIÁO VIÊN', {
                alignment: AlignmentType.CENTER,
                bold: true,
              }),
              paragraph('(Ký và ghi rõ họ tên)', {
                alignment: AlignmentType.CENTER,
                italics: true,
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

function createSupplementaryCell(text: string, width: number, bold = false): TableCell {
  const border = {
    style: BorderStyle.SINGLE,
    size: 4,
  };

  return new TableCell({
    width: {
      size: width,
      type: WidthType.PERCENTAGE,
    },
    verticalAlign: VerticalAlign.TOP,
    margins: {
      top: 80,
      bottom: 80,
      left: 100,
      right: 100,
    },
    borders: {
      top: border,
      bottom: border,
      left: border,
      right: border,
    },
    children: [
      new Paragraph({
        alignment: AlignmentType.LEFT,
        spacing: {
          after: 0,
        },
        children: [
          new TextRun({
            text,
            bold,
            size: 20,
          }),
        ],
      }),
    ],
  });
}

function createSupplementaryRow(label: string, value: string): TableRow {
  return new TableRow({
    children: [createSupplementaryCell(label, 24, true), createSupplementaryCell(value, 76)],
  });
}

function createApprovedDigitalIntegrationTable(integration: Pl3EducationPlanApprovedDigitalIntegration): Table {
  const indicatorText =
    integration.indicatorCodes.length > 0
      ? integration.indicatorCodes.join(', ')
      : 'Không có mã chỉ báo.';

  return new Table({
    width: {
      size: 100,
      type: WidthType.PERCENTAGE,
    },
    layout: TableLayoutType.FIXED,
    rows: [
      createSupplementaryRow(
        'Dòng Phụ lục III',
        `STT ${integration.distributionIndex + 1} — ${integration.lessonName}`,
      ),
      createSupplementaryRow(
        'Thành phần năng lực số',
        `${integration.componentCode} — ${integration.componentName}`,
      ),
      createSupplementaryRow('Mã chỉ báo', indicatorText),
      createSupplementaryRow('Nội dung tích hợp đã duyệt', integration.integrationSuggestion),
      createSupplementaryRow('Hoạt động học tập', integration.learningActivity),
      createSupplementaryRow('Hành động số của học sinh', integration.studentDigitalAction),
      createSupplementaryRow('Sản phẩm / minh chứng', integration.productEvidence),
      createSupplementaryRow('Gợi ý đánh giá', integration.assessmentSuggestion),
      createSupplementaryRow('Cơ sở đề xuất', integration.rationale),
    ],
  });
}

function createApprovedAiEducationIntegrationTable(
  integration: Pl3EducationPlanApprovedAiEducationIntegration,
): Table {
  return new Table({
    width: {
      size: 100,
      type: WidthType.PERCENTAGE,
    },
    layout: TableLayoutType.FIXED,
    rows: [
      createSupplementaryRow(
        'Dòng Phụ lục III',
        `STT ${integration.distributionIndex + 1} — ${integration.lessonName}`,
      ),
      createSupplementaryRow(
        'Năng lực AI',
        `${integration.componentCode} — ${integration.componentName}`,
      ),
      createSupplementaryRow('Yêu cầu cần đạt', `${integration.requirementCode} — ${integration.requirementText}`),
      createSupplementaryRow('Nội dung tích hợp đã duyệt', integration.integrationSuggestion),
      createSupplementaryRow('Hoạt động học tập', integration.learningActivity),
      createSupplementaryRow('Sản phẩm / minh chứng', integration.productEvidence),
      createSupplementaryRow('Gợi ý đánh giá', integration.assessmentSuggestion),
      createSupplementaryRow('Lưu ý an toàn / đạo đức', integration.safetyEthicsNote),
    ],
  });
}

function createApprovedDigitalIntegrationSupplement(
  document: Pl3EducationPlanDocument,
): Array<Paragraph | Table> {
  if (document.approvedDigitalIntegrations.length === 0) {
    return [];
  }

  const children: Array<Paragraph | Table> = [
    new Paragraph({
      pageBreakBefore: true,
      alignment: AlignmentType.CENTER,
      spacing: {
        after: 120,
      },
      children: [
        new TextRun({
          text: 'PHỤ TRANG',
          bold: true,
          size: 28,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: {
        after: 240,
      },
      children: [
        new TextRun({
          text: 'NỘI DUNG TÍCH HỢP NĂNG LỰC SỐ ĐÃ ĐƯỢC GIÁO VIÊN DUYỆT',
          bold: true,
          size: 24,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: {
        after: 160,
      },
      children: [
        new TextRun({
          text: 'Phần này là thông tin bổ sung ngoài bảng Phụ lục III chính thức; không làm thay đổi cấu trúc 6 cột của Phụ lục III.',
          italics: true,
          size: 20,
        }),
      ],
    }),
  ];

  for (const [index, integration] of document.approvedDigitalIntegrations.entries()) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.LEFT,
        spacing: {
          before: index === 0 ? 0 : 180,
          after: 80,
        },
        children: [
          new TextRun({
            text: `Nội dung tích hợp ${index + 1}`,
            bold: true,
            size: 22,
          }),
        ],
      }),
      createApprovedDigitalIntegrationTable(integration),
    );
  }

  return children;
}
function createApprovedAiEducationIntegrationSupplement(
  document: Pl3EducationPlanDocument,
): Array<Paragraph | Table> {
  if (document.approvedAiEducationIntegrations.length === 0) {
    return [];
  }

  const children: Array<Paragraph | Table> = [
    new Paragraph({
      pageBreakBefore: true,
      alignment: AlignmentType.CENTER,
      spacing: {
        after: 120,
      },
      children: [
        new TextRun({
          text: 'PHỤ TRANG',
          bold: true,
          size: 28,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: {
        after: 240,
      },
      children: [
        new TextRun({
          text: 'NỘI DUNG TÍCH HỢP GIÁO DỤC AI ĐÃ ĐƯỢC GIÁO VIÊN DUYỆT',
          bold: true,
          size: 24,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: {
        after: 160,
      },
      children: [
        new TextRun({
          text: 'Phần này là thông tin bổ sung ngoài bảng Phụ lục III chính thức; chỉ ghi nhận nội dung giáo dục AI đã được giáo viên chấp nhận và không làm thay đổi yêu cầu cần đạt của môn học.',
          italics: true,
          size: 20,
        }),
      ],
    }),
  ];

  for (const [index, integration] of document.approvedAiEducationIntegrations.entries()) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.LEFT,
        spacing: {
          before: index === 0 ? 0 : 180,
          after: 80,
        },
        children: [
          new TextRun({
            text: `Nội dung tích hợp AI ${index + 1}`,
            bold: true,
            size: 22,
          }),
        ],
      }),
      createApprovedAiEducationIntegrationTable(integration),
    );
  }

  return children;
}

export class DocxPl3EducationPlanDocumentRenderer implements EducationPlanDocumentRenderer<Pl3EducationPlanDocument> {
  async render(document: Pl3EducationPlanDocument): Promise<Uint8Array> {
    const minimumOtherDutyRows = 5;

    const otherDutyParagraphs = [
      ...document.otherDuties.map((value) => paragraph(value)),
      ...Array.from(
        {
          length: Math.max(0, minimumOtherDutyRows - document.otherDuties.length),
        },
        () =>
          paragraph(
            '................................................................................................................',
          ),
      ),
    ];

    const file = new Document({
      creator: 'Teaching Plan AI',
      title: 'Kế hoạch giáo dục của giáo viên - Phụ lục III',
      description: 'Phụ lục III - Kế hoạch giáo dục của giáo viên',
      sections: [
        {
          properties: {
            page: {
              size: {
                orientation: PageOrientation.LANDSCAPE,
              },
              margin: {
                top: 720,
                right: 720,
                bottom: 720,
                left: 720,
              },
            },
          },
          children: [
            paragraph('Phụ lục III', {
              alignment: AlignmentType.CENTER,
              bold: true,
              size: TITLE_FONT_SIZE,
            }),
            paragraph('KHUNG KẾ HOẠCH GIÁO DỤC CỦA GIÁO VIÊN', {
              alignment: AlignmentType.CENTER,
              bold: true,
              size: TITLE_FONT_SIZE,
            }),
            paragraph(
              '(Kèm theo Công văn số 5512/BGDĐT-GDTrH ngày 18 tháng 12 năm 2020 của Bộ GDĐT)',
              {
                alignment: AlignmentType.CENTER,
                italics: true,
                after: 120,
              },
            ),

            createInstitutionHeader(document),

            paragraph('KẾ HOẠCH GIÁO DỤC CỦA GIÁO VIÊN', {
              alignment: AlignmentType.CENTER,
              bold: true,
              size: TITLE_FONT_SIZE,
              before: 200,
            }),
            paragraph(
              'MÔN HỌC/HOẠT ĐỘNG GIÁO DỤC ' + document.subjectName + ', LỚP ' + document.className,
              {
                alignment: AlignmentType.CENTER,
                bold: true,
              },
            ),
            paragraph('(Năm học ' + document.academicYear + ')', {
              alignment: AlignmentType.CENTER,
              after: 160,
            }),

            paragraph('I. Kế hoạch dạy học', {
              bold: true,
              size: TITLE_FONT_SIZE,
            }),
            paragraph('1. Phân phối chương trình', {
              bold: true,
              before: 80,
              after: 80,
            }),

            createDistributionTable(document),

            paragraph('2. Chuyên đề lựa chọn (đối với cấp trung học phổ thông)', {
              bold: true,
              before: 160,
              after: 80,
            }),

            createElectiveTopicsTable(document),

            paragraph(
              '(1) Tên bài học/chuyên đề được xây dựng từ nội dung/chủ đề (được lấy nguyên hoặc thiết kế lại phù hợp với điều kiện thực tế của nhà trường) theo chương trình, sách giáo khoa môn học/hoạt động giáo dục.',
              {
                italics: true,
                size: SMALL_FONT_SIZE,
                pageBreakBefore: true,
                before: 120,
              },
            ),
            paragraph('(2) Số tiết được sử dụng để thực hiện bài dạy/chuyên đề.', {
              italics: true,
              size: SMALL_FONT_SIZE,
            }),
            paragraph('(3) Tuần thực hiện bài học/chuyên đề.', {
              italics: true,
              size: SMALL_FONT_SIZE,
            }),
            paragraph('(4) Thiết bị dạy học được sử dụng để tổ chức dạy học.', {
              italics: true,
              size: SMALL_FONT_SIZE,
            }),
            paragraph(
              '(5) Địa điểm tổ chức hoạt động dạy học (lớp học, phòng học bộ môn, phòng đa năng, bãi tập, tại di sản, thực địa...).',
              {
                italics: true,
                size: SMALL_FONT_SIZE,
                after: 160,
              },
            ),

            paragraph('II. Nhiệm vụ khác (nếu có):', {
              bold: true,
              after: 80,
            }),

            ...otherDutyParagraphs,

            createSignatureTable(document),

            ...createApprovedDigitalIntegrationSupplement(document),
            ...createApprovedAiEducationIntegrationSupplement(document),
          ],
        },
      ],
    });

    return Packer.toBuffer(file);
  }
}
