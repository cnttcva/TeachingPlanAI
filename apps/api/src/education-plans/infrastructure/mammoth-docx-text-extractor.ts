import { Buffer } from 'node:buffer';

import type {
  EducationPlanPl3DistributionItem,
  EducationPlanPl3ElectiveTopicItem,
  EducationPlanStructuredContent,
} from '@teaching-plan-ai/contracts';
import { Injectable } from '@nestjs/common';
import * as mammoth from 'mammoth';

import type {
  EducationPlanDocumentExtraction,
  EducationPlanDocumentSource,
  EducationPlanDocumentTextExtractor,
} from '../application/document-text-extractor-port';

type Pl3TableKind = 'distribution' | 'electiveTopics';

interface Pl3TableHeader {
  readonly kind: Pl3TableKind;
  readonly headerRowIndex: number;
}

function hasZipSignature(buffer: Buffer): boolean {
  if (buffer.length < 4) {
    return false;
  }

  if (buffer[0] !== 0x50 || buffer[1] !== 0x4b) {
    return false;
  }

  return (
    (buffer[2] === 0x03 && buffer[3] === 0x04) ||
    (buffer[2] === 0x05 && buffer[3] === 0x06) ||
    (buffer[2] === 0x07 && buffer[3] === 0x08)
  );
}

function decodeNumericEntity(value: string, radix: number): string {
  const codePoint = Number.parseInt(value, radix);

  if (!Number.isInteger(codePoint) || codePoint < 0 || codePoint > 0x10ffff) {
    return '';
  }

  return String.fromCodePoint(codePoint);
}

function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_match: string, hexadecimal: string): string =>
      decodeNumericEntity(hexadecimal, 16),
    )
    .replace(/&#([0-9]+);/g, (_match: string, decimal: string): string =>
      decodeNumericEntity(decimal, 10),
    )
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&#39;/gi, "'");
}

function htmlFragmentToText(value: string): string {
  const withoutMarkup = value
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/(?:p|div|li)>/gi, ' ')
    .replace(/<[^>]+>/g, '');

  return decodeHtmlEntities(withoutMarkup)
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractHtmlTables(html: string): readonly (readonly string[])[][] {
  const tables: string[][][] = [];

  for (const tableMatch of html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)) {
    const tableBody = tableMatch[1];

    if (tableBody === undefined) {
      continue;
    }

    const rows: string[][] = [];

    for (const rowMatch of tableBody.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const rowBody = rowMatch[1];

      if (rowBody === undefined) {
        continue;
      }

      const cells: string[] = [];

      for (const cellMatch of rowBody.matchAll(/<(?:td|th)\b[^>]*>([\s\S]*?)<\/(?:td|th)>/gi)) {
        cells.push(htmlFragmentToText(cellMatch[1] ?? ''));
      }

      if (cells.length > 0) {
        rows.push(cells);
      }
    }

    if (rows.length > 0) {
      tables.push(rows);
    }
  }

  return tables;
}

function normalizeComparable(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function identifyPl3Table(rows: readonly (readonly string[])[]): Pl3TableHeader | null {
  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index];

    if (row === undefined || row.length < 6) {
      continue;
    }

    const columns = row.slice(0, 6).map(normalizeComparable);

    const first = columns[0] ?? '';
    const second = columns[1] ?? '';
    const third = columns[2] ?? '';
    const fourth = columns[3] ?? '';
    const fifth = columns[4] ?? '';
    const sixth = columns[5] ?? '';

    if (
      first !== 'stt' ||
      !third.includes('so tiet') ||
      !fourth.includes('thoi diem') ||
      !fifth.includes('thiet bi day hoc') ||
      !sixth.includes('dia diem day hoc')
    ) {
      continue;
    }

    if (second.includes('bai hoc')) {
      return {
        kind: 'distribution',
        headerRowIndex: index,
      };
    }

    if (second.includes('chuyen de')) {
      return {
        kind: 'electiveTopics',
        headerRowIndex: index,
      };
    }
  }

  return null;
}

function parsePeriods(value: string): number | null {
  const normalized = normalizeComparable(value);
  const match = /^([1-9][0-9]{0,2})(?: tiet)?$/.exec(normalized);

  if (match === null || match[1] === undefined) {
    return null;
  }

  const periods = Number.parseInt(match[1], 10);

  return periods >= 1 && periods <= 999 ? periods : null;
}

function hasNumericSequence(value: string): boolean {
  return /^[0-9]+$/.test(normalizeComparable(value));
}

function parseDistributionRows(
  rows: readonly (readonly string[])[],
  headerRowIndex: number,
): readonly EducationPlanPl3DistributionItem[] | null {
  const result: EducationPlanPl3DistributionItem[] = [];

  for (const row of rows.slice(headerRowIndex + 1)) {
    if (!hasNumericSequence(row[0] ?? '')) {
      continue;
    }

    const lessonName = (row[1] ?? '').trim();
    const periodsText = (row[2] ?? '').trim();
    const timing = (row[3] ?? '').trim();
    const teachingEquipment = (row[4] ?? '').trim();
    const teachingLocation = (row[5] ?? '').trim();

    if (
      lessonName.length === 0 &&
      periodsText.length === 0 &&
      timing.length === 0 &&
      teachingEquipment.length === 0 &&
      teachingLocation.length === 0
    ) {
      continue;
    }

    const periods = parsePeriods(periodsText);

    if (lessonName.length === 0 || periods === null) {
      return null;
    }

    result.push({
      lessonName,
      periods,
      timing,
      teachingEquipment,
      teachingLocation,
    });
  }

  return result;
}

function parseElectiveTopicRows(
  rows: readonly (readonly string[])[],
  headerRowIndex: number,
): readonly EducationPlanPl3ElectiveTopicItem[] | null {
  const result: EducationPlanPl3ElectiveTopicItem[] = [];

  for (const row of rows.slice(headerRowIndex + 1)) {
    if (!hasNumericSequence(row[0] ?? '')) {
      continue;
    }

    const topicName = (row[1] ?? '').trim();
    const periodsText = (row[2] ?? '').trim();
    const timing = (row[3] ?? '').trim();
    const teachingEquipment = (row[4] ?? '').trim();
    const teachingLocation = (row[5] ?? '').trim();

    if (
      topicName.length === 0 &&
      periodsText.length === 0 &&
      timing.length === 0 &&
      teachingEquipment.length === 0 &&
      teachingLocation.length === 0
    ) {
      continue;
    }

    const periods = parsePeriods(periodsText);

    if (topicName.length === 0 || periods === null) {
      return null;
    }

    result.push({
      topicName,
      periods,
      timing,
      teachingEquipment,
      teachingLocation,
    });
  }

  return result;
}

function extractOtherDuties(contentText: string): readonly string[] {
  const lines = contentText.split('\n').map((line) => line.trim());

  const startIndex = lines.findIndex((line) =>
    normalizeComparable(line).startsWith('ii nhiem vu khac'),
  );

  if (startIndex < 0) {
    return [];
  }

  const duties: string[] = [];

  for (const line of lines.slice(startIndex + 1)) {
    const normalized = normalizeComparable(line);

    if (normalized.startsWith('to truong') || normalized.startsWith('giao vien')) {
      break;
    }

    if (line.length === 0 || /^[.\s…_–—-]+$/u.test(line)) {
      continue;
    }

    if (line.length <= 1_000) {
      duties.push(line);
    }

    if (duties.length >= 100) {
      break;
    }
  }

  return duties;
}

function extractStructuredContent(
  html: string,
  contentText: string,
): EducationPlanStructuredContent | null {
  const tables = extractHtmlTables(html);

  let distribution: readonly EducationPlanPl3DistributionItem[] | undefined;
  let electiveTopics: readonly EducationPlanPl3ElectiveTopicItem[] | undefined;

  for (const table of tables) {
    const header = identifyPl3Table(table);

    if (header === null) {
      continue;
    }

    if (header.kind === 'distribution' && distribution === undefined) {
      const parsed = parseDistributionRows(table, header.headerRowIndex);

      if (parsed === null) {
        return null;
      }

      distribution = parsed;
      continue;
    }

    if (header.kind === 'electiveTopics' && electiveTopics === undefined) {
      const parsed = parseElectiveTopicRows(table, header.headerRowIndex);

      if (parsed === null) {
        return null;
      }

      electiveTopics = parsed;
    }
  }

  if (distribution === undefined && electiveTopics === undefined) {
    return null;
  }

  return {
    schemaVersion: 'PL3/v1',
    distribution: distribution ?? [],
    electiveTopics: electiveTopics ?? [],
    otherDuties: extractOtherDuties(contentText),
  };
}

@Injectable()
export class MammothDocxTextExtractor implements EducationPlanDocumentTextExtractor {
  async extract(document: EducationPlanDocumentSource): Promise<EducationPlanDocumentExtraction> {
    const buffer = Buffer.from(document.bytes);

    if (!hasZipSignature(buffer)) {
      throw new Error('Uploaded document is not a ZIP-based DOCX file.');
    }

    const [rawTextResult, htmlResult] = await Promise.all([
      mammoth.extractRawText({
        buffer,
      }),
      mammoth.convertToHtml({
        buffer,
      }),
    ]);

    const contentText = rawTextResult.value.replace(/\r\n?/g, '\n').trim();

    if (contentText.length === 0) {
      throw new Error('DOCX document contains no extractable text.');
    }

    return {
      contentText,
      structuredContent: extractStructuredContent(htmlResult.value, contentText),
    };
  }
}
