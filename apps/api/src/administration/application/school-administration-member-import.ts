
import ExcelJS from 'exceljs';
import type {
  SchoolAdministrationAssignableRoleCode,
  SchoolAdministrationMemberImportIssue,
} from '@teaching-plan-ai/contracts';

export const schoolAdministrationMemberImportMaximumFileSize = 5 * 1024 * 1024;
export const schoolAdministrationMemberImportMaximumRows = 500;
export const schoolAdministrationMemberImportSheetName = 'THANH_VIEN';

const headers = ['Họ và tên', 'Email', 'Vai trò', 'Tổ chuyên môn'] as const;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface SchoolAdministrationMemberImportDocument {
  readonly fileName: string;
  readonly mimeType: string;
  readonly size: number;
  readonly bytes: Uint8Array;
}

export interface ParsedSchoolAdministrationMemberImportRow {
  readonly rowNumber: number;
  readonly displayName: string;
  readonly email: string;
  readonly roleCodes: readonly SchoolAdministrationAssignableRoleCode[];
  readonly subjectGroupName: string;
  readonly issues: readonly SchoolAdministrationMemberImportIssue[];
}

export interface ParsedSchoolAdministrationMemberImport {
  readonly issues: readonly SchoolAdministrationMemberImportIssue[];
  readonly rows: readonly ParsedSchoolAdministrationMemberImportRow[];
}

function issue(
  code: SchoolAdministrationMemberImportIssue['code'],
  message: string,
): SchoolAdministrationMemberImportIssue {
  return { code, message };
}

function normalizeText(value: string): string {
  return value.normalize('NFC').trim();
}

function readCellText(cell: { readonly text: string }): string {
  return normalizeText(cell.text);
}

function mapRoleLabel(label: string): SchoolAdministrationAssignableRoleCode | null {
  switch (label) {
    case 'Hiệu trưởng':
      return 'SCHOOL_PRINCIPAL';
    case 'Phó Hiệu trưởng':
      return 'SCHOOL_VICE_PRINCIPAL';
    case 'Tổ trưởng chuyên môn':
      return 'SUBJECT_GROUP_LEADER';
    case 'Giáo viên':
      return 'TEACHER';
    default:
      return null;
  }
}

function parseRoleCodes(
  rawValue: string,
): {
  readonly roleCodes: readonly SchoolAdministrationAssignableRoleCode[];
  readonly issues: readonly SchoolAdministrationMemberImportIssue[];
} {
  const normalized = normalizeText(rawValue);

  if (normalized.length === 0) {
    return {
      roleCodes: [],
      issues: [issue('ROLE_INVALID', 'Vai trò không được để trống.')],
    };
  }

  const labels = normalized.split(';').map((value) => normalizeText(value));

  if (labels.some((value) => value.length === 0)) {
    return {
      roleCodes: [],
      issues: [
        issue(
          'ROLE_INVALID',
          'Danh sách vai trò không hợp lệ. Nếu có nhiều vai trò, hãy phân cách bằng dấu chấm phẩy (;).',
        ),
      ],
    };
  }

  const roleCodes: SchoolAdministrationAssignableRoleCode[] = [];
  const seen = new Set<SchoolAdministrationAssignableRoleCode>();

  for (const label of labels) {
    const roleCode = mapRoleLabel(label);

    if (roleCode === null) {
      return {
        roleCodes: [],
        issues: [
          issue('ROLE_INVALID', `Vai trò "${label}" không thuộc danh mục được phép import.`),
        ],
      };
    }

    if (seen.has(roleCode)) {
      return {
        roleCodes: [],
        issues: [issue('ROLE_INVALID', `Vai trò "${label}" bị lặp lại.`)],
      };
    }

    seen.add(roleCode);
    roleCodes.push(roleCode);
  }

  return { roleCodes, issues: [] };
}

function hasNonEmptyExtraCells(row: {
  readonly cellCount: number;
  getCell(column: number): { readonly text: string };
}): boolean {
  if (row.cellCount <= headers.length) {
    return false;
  }

  for (let column = headers.length + 1; column <= row.cellCount; column += 1) {
    if (readCellText(row.getCell(column)).length > 0) {
      return true;
    }
  }

  return false;
}

export async function parseSchoolAdministrationMemberImport(
  document: SchoolAdministrationMemberImportDocument,
): Promise<ParsedSchoolAdministrationMemberImport> {
  if (
    document.size <= 0 ||
    document.size > schoolAdministrationMemberImportMaximumFileSize ||
    !document.fileName.toLowerCase().endsWith('.xlsx')
  ) {
    return {
      issues: [
        issue(
          'FILE_INVALID',
          'Chỉ chấp nhận file .xlsx có dung lượng lớn hơn 0 và không quá 5 MB.',
        ),
      ],
      rows: [],
    };
  }

  const workbook = new ExcelJS.Workbook();

  try {
    const workbookBytes = new ArrayBuffer(document.bytes.byteLength);
    new Uint8Array(workbookBytes).set(document.bytes);
    await workbook.xlsx.load(workbookBytes);
  } catch {
    return {
      issues: [issue('WORKBOOK_INVALID', 'Không thể đọc nội dung workbook Excel.')],
      rows: [],
    };
  }

  if (
    workbook.worksheets.length !== 1 ||
    workbook.worksheets[0]?.name !== schoolAdministrationMemberImportSheetName
  ) {
    return {
      issues: [
        issue(
          'SHEET_INVALID',
          `Workbook phải có đúng 01 sheet tên "${schoolAdministrationMemberImportSheetName}".`,
        ),
      ],
      rows: [],
    };
  }

  const worksheet = workbook.worksheets[0];

  if (worksheet === undefined) {
    return {
      issues: [issue('SHEET_INVALID', 'Không tìm thấy sheet dữ liệu import.')],
      rows: [],
    };
  }

  const headerRow = worksheet.getRow(1);
  const actualHeaders = headers.map((_, index) => readCellText(headerRow.getCell(index + 1)));

  if (
    actualHeaders.some((value, index) => value !== headers[index]) ||
    hasNonEmptyExtraCells(headerRow)
  ) {
    return {
      issues: [
        issue(
          'HEADER_INVALID',
          `Dòng tiêu đề phải đúng 4 cột theo thứ tự: ${headers.join(' | ')}.`,
        ),
      ],
      rows: [],
    };
  }

  const parsedRows: ParsedSchoolAdministrationMemberImportRow[] = [];

  for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber += 1) {
    const row = worksheet.getRow(rowNumber);
    const displayName = readCellText(row.getCell(1));
    const email = readCellText(row.getCell(2)).toLowerCase();
    const rawRoles = readCellText(row.getCell(3));
    const subjectGroupName = readCellText(row.getCell(4));

    if (
      displayName.length === 0 &&
      email.length === 0 &&
      rawRoles.length === 0 &&
      subjectGroupName.length === 0 &&
      !hasNonEmptyExtraCells(row)
    ) {
      continue;
    }

    const rowIssues: SchoolAdministrationMemberImportIssue[] = [];

    if (hasNonEmptyExtraCells(row)) {
      rowIssues.push(
        issue('ROW_FORMAT_INVALID', 'Dòng dữ liệu có nội dung ngoài 4 cột được phép.'),
      );
    }

    if (displayName.length === 0 || displayName.length > 255) {
      rowIssues.push(
        issue('DISPLAY_NAME_INVALID', 'Họ và tên phải có từ 1 đến 255 ký tự.'),
      );
    }

    if (email.length === 0 || email.length > 320 || !emailPattern.test(email)) {
      rowIssues.push(issue('EMAIL_INVALID', 'Email không hợp lệ.'));
    }

    const parsedRoles = parseRoleCodes(rawRoles);
    rowIssues.push(...parsedRoles.issues);

    if (
      (parsedRoles.roleCodes.includes('TEACHER') ||
        parsedRoles.roleCodes.includes('SUBJECT_GROUP_LEADER')) &&
      subjectGroupName.length === 0
    ) {
      rowIssues.push(
        issue(
          'SUBJECT_GROUP_REQUIRED',
          'Giáo viên hoặc Tổ trưởng chuyên môn phải được gán tổ chuyên môn.',
        ),
      );
    }

    if (subjectGroupName.length > 240) {
      rowIssues.push(
        issue('SUBJECT_GROUP_NOT_FOUND', 'Tên tổ chuyên môn vượt quá 240 ký tự.'),
      );
    }

    parsedRows.push({
      rowNumber,
      displayName,
      email,
      roleCodes: parsedRoles.roleCodes,
      subjectGroupName,
      issues: rowIssues,
    });
  }

  const globalIssues: SchoolAdministrationMemberImportIssue[] = [];

  if (parsedRows.length === 0) {
    globalIssues.push(issue('NO_DATA', 'File Excel chưa có thành viên để import.'));
  }

  if (parsedRows.length > schoolAdministrationMemberImportMaximumRows) {
    globalIssues.push(
      issue(
        'ROW_LIMIT_EXCEEDED',
        `Mỗi lần chỉ được import tối đa ${schoolAdministrationMemberImportMaximumRows} thành viên.`,
      ),
    );
  }

  return {
    issues: globalIssues,
    rows: parsedRows,
  };
}
