'use client';

import type {
  EducationPlanDetail,
  EducationPlanDocxImportPreview,
} from '@teaching-plan-ai/contracts';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import type { ChangeEvent, FormEvent } from 'react';
import { useEffect, useState } from 'react';

import {
  EducationPlanRequestError,
  confirmEducationPlanDocx,
  getEducationPlan,
  previewEducationPlanDocx,
  updateEducationPlanContent,
} from './education-plan-client';
import { EducationPlanAdministrativeMetadataForm } from './education-plan-administrative-metadata-form';
import { EducationPlanAiEducationSuggestions } from './education-plan-ai-education-suggestions';
import { EducationPlanConditionsForm } from './education-plan-conditions-form';
import { EducationPlanDigitalCompetencySuggestions } from './education-plan-digital-competency-suggestions';
import { EducationPlanPedagogicalSuggestions } from './education-plan-pedagogical-suggestions';
import { EducationPlanRevisionRequestPanel } from './education-plan-revision-request-panel';
import { EducationPlanStructuredContentEditor } from './education-plan-structured-content-editor';

interface EducationPlanDetailWorkspaceProps {
  readonly planId: string;
}

type LoadState =
  | {
      readonly status: 'loading';
    }
  | {
      readonly status: 'ready';
      readonly plan: EducationPlanDetail;
    }
  | {
      readonly status: 'error';
      readonly message: string;
    };

type SaveState =
  | {
      readonly status: 'idle';
    }
  | {
      readonly status: 'saving';
    }
  | {
      readonly status: 'saved';
    }
  | {
      readonly status: 'error';
      readonly message: string;
    };

type ImportState =
  | {
      readonly status: 'idle';
    }
  | {
      readonly status: 'previewing';
      readonly fileName: string;
    }
  | {
      readonly status: 'preview';
      readonly file: File;
      readonly preview: EducationPlanDocxImportPreview;
    }
  | {
      readonly status: 'confirming';
      readonly file: File;
      readonly preview: EducationPlanDocxImportPreview;
    }
  | {
      readonly status: 'imported';
      readonly fileName: string;
    }
  | {
      readonly status: 'error';
      readonly message: string;
    };

function getErrorMessage(error: unknown): string {
  if (!(error instanceof EducationPlanRequestError)) {
    return 'Không thể hoàn tất yêu cầu. Vui lòng thử lại.';
  }

  if (error.code.startsWith('EDUCATION_PLAN_DOCUMENT_')) {
    return error.message;
  }

  if (error.status === 400) {
    return 'Nội dung kế hoạch chưa hợp lệ hoặc vượt quá giới hạn cho phép.';
  }

  if (error.status === 404) {
    return 'Không tìm thấy Kế hoạch giáo dục này.';
  }

  if (error.status >= 500) {
    return 'Dịch vụ Kế hoạch giáo dục đang tạm thời không khả dụng.';
  }

  return 'Không thể hoàn tất yêu cầu. Vui lòng thử lại.';
}

export function EducationPlanDetailWorkspace({ planId }: EducationPlanDetailWorkspaceProps) {
  const router = useRouter();

  const [loadState, setLoadState] = useState<LoadState>({
    status: 'loading',
  });

  const [saveState, setSaveState] = useState<SaveState>({
    status: 'idle',
  });

  const [importState, setImportState] = useState<ImportState>({
    status: 'idle',
  });

  const [contentText, setContentText] = useState('');
  const [administrativeMetadataDirty, setAdministrativeMetadataDirty] = useState(false);
  const [manualEntryOpen, setManualEntryOpen] = useState(false);

  const [structuredContentRefreshKey, setStructuredContentRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    void getEducationPlan(planId)
      .then((plan) => {
        if (!active) {
          return;
        }

        setContentText(plan.contentText ?? '');
        setAdministrativeMetadataDirty(false);

        setLoadState({
          status: 'ready',
          plan,
        });
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }

        if (error instanceof EducationPlanRequestError && error.status === 401) {
          router.replace('/login');
          return;
        }

        setLoadState({
          status: 'error',
          message: getErrorMessage(error),
        });
      });

    return () => {
      active = false;
    };
  }, [planId, router]);

  async function handleDocxImport(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];

    input.value = '';

    if (
      file === undefined ||
      loadState.status !== 'ready' ||
      loadState.plan.status !== 'DRAFT' ||
      importState.status === 'previewing' ||
      importState.status === 'confirming'
    ) {
      return;
    }

    setManualEntryOpen(false);
    setImportState({
      status: 'previewing',
      fileName: file.name,
    });

    try {
      const preview = await previewEducationPlanDocx(planId, file);

      setImportState({
        status: 'preview',
        file,
        preview,
      });
    } catch (error: unknown) {
      if (error instanceof EducationPlanRequestError && error.status === 401) {
        router.replace('/login');
        return;
      }

      setImportState({
        status: 'error',
        message: getErrorMessage(error),
      });
    }
  }

  async function handleDocxConfirm(): Promise<void> {
    if (
      loadState.status !== 'ready' ||
      loadState.plan.status !== 'DRAFT' ||
      importState.status !== 'preview'
    ) {
      return;
    }

    const { file, preview } = importState;

    setImportState({
      status: 'confirming',
      file,
      preview,
    });

    try {
      const updated = await confirmEducationPlanDocx(
        planId,
        file,
        preview.previewFingerprint,
      );

      setLoadState({
        status: 'ready',
        plan: updated,
      });

      setContentText(updated.contentText ?? '');
      setStructuredContentRefreshKey((current) => current + 1);
      setSaveState({ status: 'idle' });
      setImportState({
        status: 'imported',
        fileName: preview.fileName,
      });
    } catch (error: unknown) {
      if (error instanceof EducationPlanRequestError && error.status === 401) {
        router.replace('/login');
        return;
      }

      setImportState({
        status: 'error',
        message: getErrorMessage(error),
      });
    }
  }
  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loadState.status !== 'ready' || saveState.status === 'saving') {
      return;
    }

    setSaveState({
      status: 'saving',
    });

    try {
      const updated = await updateEducationPlanContent(planId, {
        contentText,
      });

      setLoadState({
        status: 'ready',
        plan: updated,
      });

      setContentText(updated.contentText ?? '');

      setStructuredContentRefreshKey((current) => current + 1);

      setSaveState({
        status: 'saved',
      });
    } catch (error: unknown) {
      if (error instanceof EducationPlanRequestError && error.status === 401) {
        router.replace('/login');
        return;
      }

      setSaveState({
        status: 'error',
        message: getErrorMessage(error),
      });
    }
  }

  if (loadState.status === 'loading') {
    return (
      <section className="rounded-[28px] border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-sm text-slate-500">Đang tải Kế hoạch giáo dục...</p>
      </section>
    );
  }

  if (loadState.status === 'error') {
    return (
      <section className="rounded-[28px] border border-red-200 bg-red-50 p-8">
        <p className="text-sm font-bold text-red-700">{loadState.message}</p>

        <Link
          href="/education-plans"
          className="mt-5 inline-flex h-10 items-center rounded-xl bg-white px-4 text-sm font-bold text-slate-700 shadow-sm"
        >
          Trở về danh sách
        </Link>
      </section>
    );
  }

  const plan = loadState.plan;
  const editable = plan.status === 'DRAFT';
  const hasPersistedSourceContent = (plan.contentText ?? '').trim().length > 0;
  const importBusy = importState.status === 'previewing' || importState.status === 'confirming';

  return (
    <div className="space-y-6">
      <section className="rounded-[28px] border border-blue-100 bg-[linear-gradient(135deg,#eff6ff_0%,#ffffff_58%,#eef2ff_100%)] p-6 shadow-sm sm:p-8">
        <Link
          href="/education-plans"
          className="text-xs font-bold text-blue-700 hover:text-blue-800"
        >
          ← Danh sách Kế hoạch giáo dục
        </Link>

        <div className="mt-5 flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700">
              Nội dung kế hoạch
            </p>

            <h1 className="mt-2 text-3xl font-black tracking-[-0.035em] text-slate-950">
              {plan.title}
            </h1>

            <p className="mt-3 text-sm leading-6 text-slate-600">
              {plan.subjectName} · Khối {plan.gradeLevel} · Năm học {plan.academicYear}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700">
              {plan.status === 'DRAFT' ? 'Bản nháp' : 'Đã chốt'}
            </span>

            <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600">
              Phiên bản {plan.planVersion}
            </span>
          </div>
        </div>
      </section>

      <EducationPlanRevisionRequestPanel plan={plan} />

      <EducationPlanStructuredContentEditor
        plan={plan}
        refreshKey={structuredContentRefreshKey}
        onUpdated={(snapshot) => {
          setLoadState((current) => {
            if (current.status !== 'ready') {
              return current;
            }

            return {
              status: 'ready',
              plan: {
                ...current.plan,
                status: snapshot.planStatus,
                revision: snapshot.planRevision,
              },
            };
          });
        }}
      />

      <EducationPlanAdministrativeMetadataForm
        key={`${plan.id}:${plan.subjectGroupName ?? ''}:${plan.signingPlace ?? ''}:${plan.signingDate ?? ''}`}
        plan={plan}
        onDirtyChange={setAdministrativeMetadataDirty}
        onUpdated={(updatedPlan) => {
          setAdministrativeMetadataDirty(false);
          setLoadState({
            status: 'ready',
            plan: updatedPlan,
          });
        }}
      />
      <EducationPlanConditionsForm
        plan={plan}
        onUpdated={(updatedPlan) => {
          setLoadState({
            status: 'ready',
            plan: updatedPlan,
          });
        }}
      />
      <EducationPlanDigitalCompetencySuggestions
        plan={plan}
        hasUnsavedContent={contentText !== (plan.contentText ?? '')}
      />
      <EducationPlanAiEducationSuggestions
        plan={plan}
        hasUnsavedContent={contentText !== (plan.contentText ?? '')}
      />
      <EducationPlanPedagogicalSuggestions
        plan={plan}
        hasUnsavedContent={contentText !== (plan.contentText ?? '')}
        hasUnsavedAdministrativeMetadata={administrativeMetadataDirty}
        onPlanFinalized={(updatedPlan) => {
          setLoadState({
            status: 'ready',
            plan: updatedPlan,
          });
        }}
      />
      <form
        className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
        onSubmit={handleSave}
      >
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-violet-700">
            Nội dung nguồn
          </p>

          <h2 className="mt-2 text-xl font-black text-slate-950">Nhập Phụ lục III</h2>

          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
            Ưu tiên đính kèm tệp Word theo mẫu Phụ lục III. Teaching Plan AI chỉ lưu dữ liệu sau
            khi Thầy/Cô xem trước và xác nhận.
          </p>
        </div>

        <div className="mt-5 rounded-2xl border border-blue-100 bg-blue-50/50 p-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-blue-700 shadow-sm ring-1 ring-blue-100">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-5 w-5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m18.375 12.739-7.693 7.693a4.5 4.5 0 0 1-6.364-6.364l9.19-9.19a3 3 0 1 1 4.243 4.243l-9.193 9.192a1.5 1.5 0 0 1-2.121-2.121l8.49-8.49"
                  />
                </svg>
              </span>

              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900">
                  {importState.status === 'previewing'
                    ? importState.fileName
                    : importState.status === 'preview' || importState.status === 'confirming'
                      ? importState.preview.fileName
                      : importState.status === 'imported'
                        ? importState.fileName
                        : 'Đính kèm Phụ lục III từ Word'}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {hasPersistedSourceContent
                    ? 'Kế hoạch đã có nội dung nguồn.'
                    : 'Tệp .docx · tối đa 10 MB'}
                </p>
              </div>
            </div>

            <label
              className={[
                'inline-flex h-10 shrink-0 items-center justify-center rounded-xl px-4 text-xs font-bold transition',
                editable && !importBusy && !hasPersistedSourceContent
                  ? 'cursor-pointer bg-white text-blue-700 shadow-sm ring-1 ring-blue-200 hover:bg-blue-50'
                  : 'cursor-not-allowed bg-slate-100 text-slate-400',
              ].join(' ')}
            >
              {importState.status === 'previewing'
                ? 'Đang xem trước...'
                : importState.status === 'preview' || importState.status === 'confirming'
                  ? 'Chọn tệp khác'
                  : 'Chọn tệp'}

              <input
                type="file"
                accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                disabled={!editable || importBusy || hasPersistedSourceContent}
                onChange={handleDocxImport}
                className="sr-only"
              />
            </label>
          </div>

          {(importState.status === 'preview' || importState.status === 'confirming') && (
            <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap gap-2 text-xs font-semibold text-slate-600">
                <span className="rounded-full bg-slate-100 px-3 py-1">
                  {importState.preview.distributionCount} bài học
                </span>
                <span className="rounded-full bg-slate-100 px-3 py-1">
                  {importState.preview.totalPeriods} tiết
                </span>
                {importState.preview.electiveTopicCount > 0 ? (
                  <span className="rounded-full bg-slate-100 px-3 py-1">
                    {importState.preview.electiveTopicCount} chuyên đề
                  </span>
                ) : null}
              </div>

              <div className="mt-4 max-h-[360px] overflow-auto rounded-xl border border-slate-200">
                <table className="min-w-[920px] w-full border-collapse text-left text-xs">
                  <thead className="sticky top-0 bg-slate-100 text-slate-700">
                    <tr>
                      <th className="border-b px-3 py-2">STT</th>
                      <th className="border-b px-3 py-2">Bài học</th>
                      <th className="border-b px-3 py-2">Số tiết</th>
                      <th className="border-b px-3 py-2">Thời điểm</th>
                      <th className="border-b px-3 py-2">Thiết bị</th>
                      <th className="border-b px-3 py-2">Địa điểm</th>
                    </tr>
                  </thead>
                  <tbody>
                    {importState.preview.structuredContent.distribution.map((item, index) => (
                      <tr key={`${index}:${item.lessonName}`} className="align-top">
                        <td className="border-b px-3 py-2 text-slate-500">{index + 1}</td>
                        <td className="border-b px-3 py-2 font-semibold text-slate-900">
                          {item.lessonName}
                        </td>
                        <td className="border-b px-3 py-2">{item.periods}</td>
                        <td className="border-b px-3 py-2">{item.timing || '—'}</td>
                        <td className="border-b px-3 py-2">{item.teachingEquipment || '—'}</td>
                        <td className="border-b px-3 py-2">{item.teachingLocation || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {importState.preview.structuredContent.electiveTopics.length > 0 ? (
                <div className="mt-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Chuyên đề lựa chọn
                  </p>
                  <ul className="mt-2 space-y-1 text-sm text-slate-700">
                    {importState.preview.structuredContent.electiveTopics.map((topic, index) => (
                      <li key={`${index}:${topic.topicName}`}>
                        {index + 1}. {topic.topicName} · {topic.periods} tiết
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="mt-4 flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  disabled={importState.status === 'confirming'}
                  onClick={() => setImportState({ status: 'idle' })}
                  className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 disabled:opacity-60"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={importState.status === 'confirming'}
                  onClick={() => void handleDocxConfirm()}
                  className="h-10 rounded-xl bg-blue-700 px-5 text-xs font-bold text-white shadow-sm disabled:opacity-60"
                >
                  {importState.status === 'confirming' ? 'Đang nhập...' : 'Xác nhận nhập'}
                </button>
              </div>
            </div>
          )}

          {importState.status === 'imported' && (
            <p role="status" className="mt-3 text-sm font-semibold text-emerald-700">
              Đã nhập Phụ lục III từ {importState.fileName}. Vui lòng kiểm tra bảng kế hoạch.
            </p>
          )}

          {importState.status === 'error' && (
            <p role="alert" className="mt-3 text-sm font-semibold text-red-700">
              {importState.message}
            </p>
          )}
        </div>

        {editable ? (
          <button
            type="button"
            onClick={() => {
              setManualEntryOpen((current) => !current);
              setImportState({ status: 'idle' });
            }}
            className="mt-4 text-sm font-bold text-slate-600 underline decoration-slate-300 underline-offset-4 hover:text-slate-900"
          >
            {manualEntryOpen ? 'Ẩn vùng nhập thủ công' : 'Nhập bằng cách dán nội dung thủ công'}
          </button>
        ) : null}

        {manualEntryOpen ? (
          <div className="mt-4">
            <div className="flex justify-end">
              <span className="text-xs font-semibold text-slate-400">
                {contentText.length.toLocaleString('vi-VN')} / 500.000 ký tự
              </span>
            </div>

            <textarea
              name="contentText"
              required
              maxLength={500000}
              rows={24}
              value={contentText}
              disabled={!editable || saveState.status === 'saving'}
              onChange={(event) => {
                setContentText(event.target.value);

                if (saveState.status !== 'idle') {
                  setSaveState({ status: 'idle' });
                }
              }}
              className="mt-2 min-h-[520px] w-full resize-y rounded-2xl border border-slate-200 bg-slate-50/50 p-4 font-mono text-sm leading-6 text-slate-800 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100"
              placeholder={
                'Ví dụ:\nKẾ HOẠCH GIÁO DỤC MÔN ...\nNăm học 2026-2027\n\n1. Phân phối chương trình...\n2. Nội dung các bài học...'
              }
            />

            {saveState.status === 'error' && (
              <p
                role="alert"
                className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {saveState.message}
              </p>
            )}

            {saveState.status === 'saved' && (
              <p
                role="status"
                className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700"
              >
                Nội dung kế hoạch đã được lưu thành công.
              </p>
            )}

            <div className="mt-5 flex justify-end">
              <button
                type="submit"
                disabled={!editable || saveState.status === 'saving'}
                className="flex h-11 items-center justify-center rounded-2xl bg-blue-700 px-6 text-sm font-bold text-white shadow-lg shadow-blue-700/20 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saveState.status === 'saving' ? 'Đang lưu nội dung...' : 'Lưu nội dung'}
              </button>
            </div>
          </div>
        ) : null}

        {!editable && (
          <p className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
            Kế hoạch đã chốt nên không thể chỉnh sửa nội dung.
          </p>
        )}
      </form>
    </div>
  );
}
