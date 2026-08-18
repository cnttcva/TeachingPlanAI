'use client';

import type { EducationPlanDetail } from '@teaching-plan-ai/contracts';

import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';

import { updateEducationPlanAdministrativeMetadata } from './education-plan-client';

interface EducationPlanAdministrativeMetadataFormProps {
  readonly plan: EducationPlanDetail;
  readonly onUpdated: (plan: EducationPlanDetail) => void;
}

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

export function EducationPlanAdministrativeMetadataForm({
  plan,
  onUpdated,
}: EducationPlanAdministrativeMetadataFormProps) {
  const [subjectGroupName, setSubjectGroupName] = useState(plan.subjectGroupName ?? '');
  const [signingPlace, setSigningPlace] = useState(plan.signingPlace ?? '');
  const [signingDate, setSigningDate] = useState(plan.signingDate ?? '');
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const isFinalized = plan.status === 'FINALIZED';

  useEffect(() => {
    setSubjectGroupName(plan.subjectGroupName ?? '');
    setSigningPlace(plan.signingPlace ?? '');
    setSigningDate(plan.signingDate ?? '');
    setSaveState('idle');
    setErrorMessage('');
  }, [plan.id, plan.revision, plan.subjectGroupName, plan.signingPlace, plan.signingDate]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    if (saveState === 'saving') {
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
          disabled={saveState === 'saving'}
          className="rounded-xl bg-blue-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-600 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {saveState === 'saving' ? 'Đang lưu...' : 'Lưu thông tin hành chính'}
        </button>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <label className="block">
          <span className="text-sm font-semibold text-slate-700">Tổ chuyên môn</span>

          <input
            type="text"
            value={subjectGroupName}
            maxLength={240}
            disabled={saveState === 'saving'}
            required={isFinalized}
            onChange={(event) => {
              setSubjectGroupName(event.target.value);
              setSaveState('idle');
            }}
            placeholder="Ví dụ: Tổ Toán - Tin"
            className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 disabled:bg-slate-100"
          />
        </label>

        <label className="block">
          <span className="text-sm font-semibold text-slate-700">Địa danh ký</span>

          <input
            type="text"
            value={signingPlace}
            maxLength={160}
            disabled={saveState === 'saving'}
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
            disabled={saveState === 'saving'}
            required={isFinalized}
            onChange={(event) => {
              setSigningDate(event.target.value);
              setSaveState('idle');
            }}
            className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 disabled:bg-slate-100"
          />
        </label>
      </div>

      {saveState === 'saved' ? (
        <p className="mt-4 text-sm font-semibold text-emerald-700">Đã lưu thông tin hành chính.</p>
      ) : null}

      {saveState === 'error' ? (
        <p className="mt-4 text-sm font-semibold text-red-700">{errorMessage}</p>
      ) : null}

      {isFinalized ? (
        <p className="mt-4 text-sm text-slate-500">
          Kế hoạch đã chốt; chỉ thông tin hành chính phục vụ xuất Word vẫn có thể cập nhật. Nội
          dung chuyên môn vẫn được khóa.
        </p>
      ) : null}
    </form>
  );
}
