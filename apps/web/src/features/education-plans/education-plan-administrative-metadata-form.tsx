'use client';

import type { EducationPlanDetail } from '@teaching-plan-ai/contracts';

import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';

import {
  getSchoolSubjectGroupOptions,
  updateEducationPlanAdministrativeMetadata,
} from './education-plan-client';

interface EducationPlanAdministrativeMetadataFormProps {
  readonly plan: EducationPlanDetail;
  readonly onUpdated: (plan: EducationPlanDetail) => void;
  readonly onDirtyChange: (dirty: boolean) => void;
}

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

type SubjectGroupOptionsState =
  | { readonly status: 'loading' }
  | {
      readonly status: 'ready';
      readonly subjectGroups: readonly { readonly id: string; readonly name: string }[];
    }
  | { readonly status: 'error'; readonly message: string };

export function EducationPlanAdministrativeMetadataForm({
  plan,
  onUpdated,
  onDirtyChange,
}: EducationPlanAdministrativeMetadataFormProps) {
  const [subjectGroupName, setSubjectGroupName] = useState(plan.subjectGroupName ?? '');
  const [signingPlace, setSigningPlace] = useState(plan.signingPlace ?? '');
  const [signingDate, setSigningDate] = useState(plan.signingDate ?? '');
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [subjectGroupOptionsState, setSubjectGroupOptionsState] =
    useState<SubjectGroupOptionsState>({ status: 'loading' });

  const isFinalized = plan.status === 'FINALIZED';
  const persistedSubjectGroupName = plan.subjectGroupName?.trim() ?? '';
  const persistedSigningPlace = plan.signingPlace?.trim() ?? '';
  const persistedSigningDate = plan.signingDate?.trim() ?? '';
  const hasUnsavedAdministrativeMetadata =
    subjectGroupName.trim() !== persistedSubjectGroupName ||
    signingPlace.trim() !== persistedSigningPlace ||
    signingDate.trim() !== persistedSigningDate;

  useEffect(() => {
    onDirtyChange(hasUnsavedAdministrativeMetadata);
  }, [hasUnsavedAdministrativeMetadata, onDirtyChange]);

  useEffect(() => {
    let active = true;


    void getSchoolSubjectGroupOptions()
      .then((result) => {
        if (!active) {
          return;
        }

        setSubjectGroupOptionsState({
          status: 'ready',
          subjectGroups: result.subjectGroups,
        });
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }

        setSubjectGroupOptionsState({
          status: 'error',
          message:
            error instanceof Error
              ? error.message
              : 'Không thể tải danh sách tổ chuyên môn.',
        });
      });

    return () => {
      active = false;
    };
  }, [plan.id]);

  const subjectGroupOptions =
    subjectGroupOptionsState.status === 'ready' ? subjectGroupOptionsState.subjectGroups : [];
  const currentSubjectGroupIsListed = subjectGroupOptions.some(
    (group) => group.name === subjectGroupName,
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    if (isFinalized || saveState === 'saving') {
      return;
    }

    setSaveState('saving');
    setErrorMessage('');

    try {
      const updatedPlan = await updateEducationPlanAdministrativeMetadata(plan.id, {
        subjectGroupName: subjectGroupName.trim().length === 0 ? null : subjectGroupName.trim(),
        signingPlace: signingPlace.trim().length === 0 ? null : signingPlace.trim(),
        signingDate: signingDate.trim().length === 0 ? null : signingDate.trim(),
      });

      onUpdated(updatedPlan);
      setSaveState('saved');
    } catch (error: unknown) {
      setSaveState('error');
      setErrorMessage(
        error instanceof Error ? error.message : 'Không thể lưu thông tin hành chính.',
      );
    }
  }

  return (
    <form
      className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
      onSubmit={(event) => {
        void handleSubmit(event);
      }}
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700">
            Thông tin hành chính
          </p>

          <h2 className="mt-2 text-xl font-black text-slate-950">Thông tin dùng khi xuất Word</h2>

          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
            Giáo viên xác nhận Tổ chuyên môn, địa danh ký và ngày ký. Teaching Plan AI không tự suy
            đoán các thông tin này.
          </p>
        </div>

        <button
          type="submit"
          disabled={isFinalized || saveState === 'saving'}
          className="rounded-xl bg-blue-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-600 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {saveState === 'saving'
            ? 'Đang lưu...'
            : isFinalized
              ? 'Đã chốt'
              : 'Lưu thông tin hành chính'}
        </button>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <label className="block">
          <span className="text-sm font-semibold text-slate-700">Tổ chuyên môn</span>

          <select
            value={subjectGroupName}
            disabled={
              isFinalized ||
              saveState === 'saving' ||
              subjectGroupOptionsState.status === 'loading'
            }
            required={isFinalized}
            onChange={(event) => {
              setSubjectGroupName(event.target.value);
              setSaveState('idle');
            }}
            className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 disabled:bg-slate-100"
          >
            <option value="">Chọn tổ chuyên môn</option>
            {subjectGroupName.length > 0 && !currentSubjectGroupIsListed ? (
              <option value={subjectGroupName}>{subjectGroupName} (đã lưu)</option>
            ) : null}
            {subjectGroupOptions.map((group) => (
              <option key={group.id} value={group.name}>
                {group.name}
              </option>
            ))}
          </select>

          {subjectGroupOptionsState.status === 'loading' ? (
            <span className="mt-2 block text-xs text-slate-500">Đang tải danh sách tổ...</span>
          ) : null}

          {subjectGroupOptionsState.status === 'error' ? (
            <span className="mt-2 block text-xs text-red-600">
              {subjectGroupOptionsState.message}
            </span>
          ) : null}
        </label>

        <label className="block">
          <span className="text-sm font-semibold text-slate-700">Địa danh ký</span>

          <input
            type="text"
            value={signingPlace}
            maxLength={160}
            disabled={isFinalized || saveState === 'saving'}
            required={isFinalized}
            onChange={(event) => {
              setSigningPlace(event.target.value);
              setSaveState('idle');
            }}
            placeholder="Ví dụ: Ea Kar"
            className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 disabled:bg-slate-100"
          />
        </label>

        <label className="block">
          <span className="text-sm font-semibold text-slate-700">Ngày ký</span>

          <input
            type="date"
            value={signingDate}
            disabled={isFinalized || saveState === 'saving'}
            required={isFinalized}
            onChange={(event) => {
              setSigningDate(event.target.value);
              setSaveState('idle');
            }}
            className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 disabled:bg-slate-100"
          />
        </label>
      </div>

      {hasUnsavedAdministrativeMetadata && !isFinalized ? (
        <p role="status" className="mt-4 text-sm font-semibold text-amber-700">
          Có thay đổi thông tin hành chính chưa lưu.
        </p>
      ) : null}

      {saveState === 'saved' ? (
        <p className="mt-4 text-sm font-semibold text-emerald-700">Đã lưu thông tin hành chính.</p>
      ) : null}

      {saveState === 'error' ? (
        <p className="mt-4 text-sm font-semibold text-red-700">{errorMessage}</p>
      ) : null}

      {isFinalized ? (
        <p className="mt-4 text-sm text-slate-500">
          Kế hoạch đã chốt và không chỉnh sửa trực tiếp. Nếu cần thay đổi, hãy gửi yêu cầu điều
          chỉnh ở phía trên.
        </p>
      ) : null}
    </form>
  );
}
