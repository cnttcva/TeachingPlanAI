import { Buffer } from 'node:buffer';

import { Injectable } from '@nestjs/common';
import * as mammoth from 'mammoth';

import type {
  EducationPlanDocumentSource,
  EducationPlanDocumentTextExtractor,
} from '../application/document-text-extractor-port';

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

@Injectable()
export class MammothDocxTextExtractor implements EducationPlanDocumentTextExtractor {
  async extract(document: EducationPlanDocumentSource): Promise<string> {
    const buffer = Buffer.from(document.bytes);

    if (!hasZipSignature(buffer)) {
      throw new Error('Uploaded document is not a ZIP-based DOCX file.');
    }

    const result = await mammoth.extractRawText({
      buffer,
    });

    const contentText = result.value.replace(/\r\n?/g, '\n').trim();

    if (contentText.length === 0) {
      throw new Error('DOCX document contains no extractable text.');
    }

    return contentText;
  }
}
