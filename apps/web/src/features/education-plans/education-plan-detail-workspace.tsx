'use client';

import type { EducationPlanDetail } from '@teaching-plan-ai/contracts';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import type { ChangeEvent, FormEvent } from 'react';
import { useEffect, useState } from 'react';

import {
  EducationPlanRequestError,
  getEducationPlan,
  importEducationPlanDocx,
  updateEducationPlanContent,
} from './education-plan-client';
import { EducationPlanAdministrativeMetadataForm } from './education-plan-administrative-metadata-form';
import { EducationPlanAiEducationSuggestions } from './education-plan-ai-education-suggestions';
import { EducationPlanConditionsForm } from './education-plan-conditions-form';
import { EducationPlanDigitalCompetencySuggestions } from './education-plan-digital-competency-suggestions';
import { EducationPlanPedagogicalSuggestions } from './education-plan-pedagogical-suggestions';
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
      readonly status: 'importing';
    }
  | {
      readonly status: 'imported';
    }
  | {
      readonly status: 'error';
      readonly message: string;
    };

function getErrorMessage(error: unknown): string {
  if (!(error instanceof EducationPlanRequestError)) {
    return 'Không thể hoàn tất yêu cầu. Vui lòng thử lại.';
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

  const [structuredContentRefreshKey, setStructuredContentRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    void getEducationPlan(planId)
      .then((plan) => {
        if (!active) {
          return;
        }

        setContentText(plan.contentText ?? '');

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
      importState.status === 'importing'
    ) {
      return;
    }

    setImportState({
      status: 'importing',
    });

    try {
      const updated = await importEducationPlanDocx(planId, file);

      setLoadState({
        status: 'ready',
        plan: updated,
      });

      setContentText(updated.contentText ?? '');

      setStructuredContentRefreshKey((current) => current + 1);

      setSaveState({
        status: 'idle',
      });

      setImportState({
        status: 'imported',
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
              Revision {plan.revision}
            </span>
          </div>
        </div>
      </section>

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
        plan={plan}
        onUpdated={(updatedPlan) => {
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
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-violet-700">
              Nội dung nguồn
            </p>

            <h2 className="mt-2 text-xl font-black text-slate-950">
              Dán Kế hoạch giáo dục hiện có
            </h2>

            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
              Dán nội dung kế hoạch của giáo viên vào vùng bên dưới. Đây sẽ là nguồn để Teaching
              Plan AI phân tích và đề xuất tích hợp năng lực số ở các bước tiếp theo.
            </p>
          </div>

          <span className="text-xs font-semibold text-slate-400">
            {contentText.length.toLocaleString('vi-VN')} / 500.000 ký tự
          </span>
        </div>

        <div className="mt-6 rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-bold text-slate-900">Nhập nội dung từ Microsoft Word</p>

              <p className="mt-1 text-xs leading-5 text-slate-500">
                Chọn file .docx tối đa 10 MB. Nội dung văn bản sẽ được trích xuất và lưu vào kế
                hoạch hiện tại.
              </p>
            </div>

            <label
              className={[
                'inline-flex h-11 shrink-0 items-center justify-center rounded-2xl px-5 text-sm font-bold transition',
                editable && importState.status !== 'importing'
                  ? 'cursor-pointer bg-white text-blue-700 shadow-sm ring-1 ring-blue-200 hover:bg-blue-50'
                  : 'cursor-not-allowed bg-slate-100 text-slate-400',
              ].join(' ')}
            >
              {importState.status === 'importing'
                ? 'Đang đọc file Word...'
                : 'Nhập từ Word (.docx)'}

              <input
                type="file"
                accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                disabled={!editable || importState.status === 'importing'}
                onChange={handleDocxImport}
                className="sr-only"
              />
            </label>
          </div>

          {importState.status === 'imported' && (
            <p role="status" className="mt-3 text-sm font-semibold text-emerald-700">
              Đã nhập và lưu nội dung từ file Word thành công.
            </p>
          )}

          {importState.status === 'error' && (
            <p role="alert" className="mt-3 text-sm font-semibold text-red-700">
              {importState.message}
            </p>
          )}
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
              setSaveState({
                status: 'idle',
              });
            }

            if (importState.status !== 'idle') {
              setImportState({
                status: 'idle',
              });
            }
          }}
          className="mt-6 min-h-[520px] w-full resize-y rounded-2xl border border-slate-200 bg-slate-50/50 p-4 font-mono text-sm leading-6 text-slate-800 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100"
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

        {!editable && (
          <p className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
            Kế hoạch đã chốt nên không thể chỉnh sửa nội dung.
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs leading-5 text-slate-400">
            Nội dung được lưu trực tiếp vào hồ sơ kế hoạch của giáo viên.
          </p>

          <button
            type="submit"
            disabled={!editable || saveState.status === 'saving'}
            className="flex h-11 items-center justify-center rounded-2xl bg-blue-700 px-6 text-sm font-bold text-white shadow-lg shadow-blue-700/20 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saveState.status === 'saving' ? 'Đang lưu nội dung...' : 'Lưu nội dung'}
          </button>
        </div>
      </form>
    </div>
  );
}
