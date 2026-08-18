'use client';

import type {
  SchoolAdministrationMemberImportConfirmResult,
  SchoolAdministrationMemberImportPreview,
} from '@teaching-plan-ai/contracts';

import { useState } from 'react';

import {
  confirmSchoolAdministrationMembers,
  previewSchoolAdministrationMembers,
  SchoolAdministrationMemberImportRequestError,
} from './school-administration-member-import-client';

interface SchoolAdministrationMemberImportPanelProps {
  readonly disabled: boolean;
  readonly onImported: () => Promise<void>;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof SchoolAdministrationMemberImportRequestError) {
    if (error.status === 401) {
      return 'Phiên đăng nhập không còn hợp lệ.';
    }

    if (error.status === 403) {
      return 'Tài khoản hiện không có quyền import thành viên nhà trường.';
    }

    return error.message;
  }

  return 'Không thể hoàn tất thao tác import thành viên. Vui lòng thử lại.';
}

function roleName(roleCode: string): string {
  switch (roleCode) {
    case 'SCHOOL_PRINCIPAL':
      return 'Hiệu trưởng';
    case 'SCHOOL_VICE_PRINCIPAL':
      return 'Phó Hiệu trưởng';
    case 'SUBJECT_GROUP_LEADER':
      return 'Tổ trưởng chuyên môn';
    case 'TEACHER':
      return 'Giáo viên';
    default:
      return roleCode;
  }
}

export function SchoolAdministrationMemberImportPanel({
  disabled,
  onImported,
}: SchoolAdministrationMemberImportPanelProps) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<SchoolAdministrationMemberImportPreview | null>(null);
  const [result, setResult] =
    useState<SchoolAdministrationMemberImportConfirmResult | null>(null);
  const [busy, setBusy] = useState<'preview' | 'confirm' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshWarning, setRefreshWarning] = useState<string | null>(null);

  const actionDisabled = disabled || busy !== null;

  async function handlePreview() {
    if (file === null || actionDisabled) {
      return;
    }

    setBusy('preview');
    setError(null);
    setRefreshWarning(null);
    setResult(null);

    try {
      setPreview(await previewSchoolAdministrationMembers(file));
    } catch (caught: unknown) {
      setPreview(null);
      setError(getErrorMessage(caught));
    } finally {
      setBusy(null);
    }
  }

  async function handleConfirm() {
    if (file === null || preview === null || !preview.canImport || actionDisabled) {
      return;
    }

    if (
      !window.confirm(
        `Xác nhận import ${preview.totalRows} thành viên? Hệ thống sẽ tạo toàn bộ trong một giao dịch; nếu có xung đột, toàn bộ batch sẽ bị hủy.`,
      )
    ) {
      return;
    }

    setBusy('confirm');
    setError(null);
    setRefreshWarning(null);

    try {
      const confirmed = await confirmSchoolAdministrationMembers(file);
      setResult(confirmed);
      setPreview(null);

      try {
        await onImported();
      } catch {
        setRefreshWarning(
          'Import đã hoàn tất nhưng danh sách thành viên chưa làm mới được. Hãy bấm “Làm mới” ở phần Thành viên nhà trường.',
        );
      }
    } catch (caught: unknown) {
      setError(getErrorMessage(caught));
    } finally {
      setBusy(null);
    }
  }

  async function copyCredentials() {
    if (result === null) {
      return;
    }

    const text = result.credentials
      .map(
        (credential) =>
          `${credential.displayName}\t${credential.email}\t${credential.temporaryPassword}`,
      )
      .join('\n');

    try {
      await navigator.clipboard.writeText(text);
    } catch {
      setError('Không thể sao chép tự động. Hãy sao chép trực tiếp từ bảng kết quả.');
    }
  }

  return (
    <section className="rounded-[28px] border border-cyan-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-cyan-700">
            Import thành viên nhà trường
          </p>
          <h2 className="mt-2 text-xl font-black text-slate-950">
            Nhập tài khoản, vai trò và tổ chuyên môn từ Excel
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            File Excel không chứa mật khẩu. Hệ thống kiểm tra trước khi ghi dữ liệu và chỉ tạo
            tài khoản khi toàn bộ các dòng hợp lệ.
          </p>
        </div>

        <a
          href="/Mau_import_thanh_vien_nha_truong.xlsx"
          download
          className="w-fit rounded-xl border border-cyan-200 bg-cyan-50 px-4 py-2 text-xs font-bold text-cyan-800"
        >
          Tải file mẫu
        </a>
      </div>

      <div className="mt-5 grid gap-3 lg:grid-cols-[1fr_auto_auto] lg:items-end">
        <label className="space-y-1.5">
          <span className="text-xs font-bold text-slate-600">File Excel (.xlsx)</span>
          <input
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            disabled={actionDisabled}
            onChange={(event) => {
              const selected = event.currentTarget.files?.[0] ?? null;
              setFile(selected);
              setPreview(null);
              setResult(null);
              setError(null);
              setRefreshWarning(null);
            }}
            className="block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
          />
        </label>

        <button
          type="button"
          disabled={actionDisabled || file === null}
          onClick={() => {
            void handlePreview();
          }}
          className="h-11 rounded-xl bg-cyan-700 px-4 text-xs font-bold text-white disabled:opacity-50"
        >
          {busy === 'preview' ? 'Đang kiểm tra...' : 'Xem trước'}
        </button>

        <button
          type="button"
          disabled={actionDisabled || preview === null || !preview.canImport}
          onClick={() => {
            void handleConfirm();
          }}
          className="h-11 rounded-xl bg-emerald-700 px-4 text-xs font-bold text-white disabled:opacity-50"
        >
          {busy === 'confirm' ? 'Đang import...' : 'Xác nhận import'}
        </button>
      </div>

      <p className="mt-3 text-xs leading-5 text-slate-500">
        Tối đa 5 MB và 500 thành viên/lần. Vai trò dùng tên: Giáo viên; Tổ trưởng chuyên môn;
        Hiệu trưởng; Phó Hiệu trưởng. Nếu một người có nhiều vai trò, phân cách bằng dấu “;”.
      </p>

      {error !== null && (
        <div
          role="alert"
          className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {refreshWarning !== null && (
        <div
          role="status"
          className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
        >
          {refreshWarning}
        </div>
      )}

      {preview !== null && (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap gap-2 text-xs font-bold">
            <span className="rounded-full border border-slate-200 px-3 py-1.5 text-slate-700">
              Tổng: {preview.totalRows}
            </span>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-emerald-700">
              Hợp lệ: {preview.validRows}
            </span>
            <span className="rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-red-700">
              Lỗi: {preview.invalidRows}
            </span>
          </div>

          {preview.issues.length > 0 && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs leading-5 text-red-700">
              {preview.issues.map((previewIssue, index) => (
                <p key={`${previewIssue.code}:${index}`}>{previewIssue.message}</p>
              ))}
            </div>
          )}

          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="min-w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2">Dòng</th>
                  <th className="px-3 py-2">Họ và tên</th>
                  <th className="px-3 py-2">Email</th>
                  <th className="px-3 py-2">Vai trò</th>
                  <th className="px-3 py-2">Tổ chuyên môn</th>
                  <th className="px-3 py-2">Kết quả</th>
                </tr>
              </thead>
              <tbody>
                {preview.rows.map((row) => (
                  <tr key={row.rowNumber} className="border-t border-slate-100 align-top">
                    <td className="px-3 py-2 font-semibold text-slate-500">{row.rowNumber}</td>
                    <td className="px-3 py-2 font-semibold text-slate-900">{row.displayName}</td>
                    <td className="px-3 py-2 text-slate-700">{row.email}</td>
                    <td className="px-3 py-2 text-slate-700">
                      {row.roleCodes.map(roleName).join('; ')}
                    </td>
                    <td className="px-3 py-2 text-slate-700">{row.subjectGroupName || '—'}</td>
                    <td className="px-3 py-2">
                      {row.issues.length === 0 ? (
                        <span className="font-bold text-emerald-700">Hợp lệ</span>
                      ) : (
                        <div className="space-y-1 text-red-700">
                          {row.issues.map((rowIssue, index) => (
                            <p key={`${rowIssue.code}:${index}`}>{rowIssue.message}</p>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {result !== null && (
        <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
            <div>
              <p className="text-sm font-black text-emerald-900">
                Đã import {result.importedCount} thành viên.
              </p>
              <p className="mt-1 text-xs leading-5 text-emerald-800">
                Mật khẩu ban đầu chỉ xuất hiện trong kết quả này. Hãy bàn giao riêng cho từng
                người và yêu cầu đổi mật khẩu tại trang Tài khoản.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                void copyCredentials();
              }}
              className="w-fit rounded-xl border border-emerald-300 bg-white px-3 py-2 text-xs font-bold text-emerald-800"
            >
              Sao chép danh sách cấp tài khoản
            </button>
          </div>

          <div className="mt-4 overflow-x-auto rounded-xl border border-emerald-200 bg-white">
            <table className="min-w-full text-left text-xs">
              <thead className="bg-emerald-50 text-emerald-800">
                <tr>
                  <th className="px-3 py-2">Họ và tên</th>
                  <th className="px-3 py-2">Email</th>
                  <th className="px-3 py-2">Mật khẩu ban đầu</th>
                </tr>
              </thead>
              <tbody>
                {result.credentials.map((credential) => (
                  <tr key={credential.email} className="border-t border-emerald-100">
                    <td className="px-3 py-2 font-semibold text-slate-900">
                      {credential.displayName}
                    </td>
                    <td className="px-3 py-2 text-slate-700">{credential.email}</td>
                    <td className="px-3 py-2 font-mono text-slate-900">
                      {credential.temporaryPassword}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            type="button"
            onClick={() => {
              setResult(null);
            }}
            className="mt-3 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700"
          >
            Xóa mật khẩu khỏi màn hình
          </button>
        </div>
      )}
    </section>
  );
}
