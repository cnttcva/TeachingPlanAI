'use client';

import type {
  EducationPlanDetail,
  UpdateEducationPlanConditionsRequest,
} from '@teaching-plan-ai/contracts';

import { useRouter } from 'next/navigation';

import type { FormEvent } from 'react';
import { useState } from 'react';

import { EducationPlanRequestError, updateEducationPlanConditions } from './education-plan-client';

interface EducationPlanConditionsFormProps {
  readonly plan: EducationPlanDetail;
  readonly onUpdated: (plan: EducationPlanDetail) => void;
}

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

function readString(formData: FormData, key: string): string {
  const value = formData.get(key);

  return typeof value === 'string' ? value : '';
}

function getErrorMessage(error: unknown): string {
  if (!(error instanceof EducationPlanRequestError)) {
    return 'Không thể lưu điều kiện thực tế. Vui lòng thử lại.';
  }

  if (error.status === 400) {
    return 'Thông tin điều kiện thực tế chưa hợp lệ.';
  }

  if (error.status === 404) {
    return 'Không tìm thấy Kế hoạch giáo dục hoặc kế hoạch không còn có thể chỉnh sửa.';
  }

  if (error.status >= 500) {
    return 'Dịch vụ Kế hoạch giáo dục đang tạm thời không khả dụng.';
  }

  return 'Không thể lưu điều kiện thực tế. Vui lòng thử lại.';
}

export function EducationPlanConditionsForm({ plan, onUpdated }: EducationPlanConditionsFormProps) {
  const router = useRouter();

  const [saveState, setSaveState] = useState<SaveState>({
    status: 'idle',
  });

  const conditions = plan.conditions;

  const editable = plan.status === 'DRAFT';
  const saving = saveState.status === 'saving';

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editable || saving) {
      return;
    }

    const formData = new FormData(event.currentTarget);
    const classSizeText = readString(formData, 'classSize').trim();

    const classSize = classSizeText.length === 0 ? null : Number(classSizeText);

    const request: UpdateEducationPlanConditionsRequest = {
      internetAccess: readString(
        formData,
        'internetAccess',
      ) as UpdateEducationPlanConditionsRequest['internetAccess'],

      studentDeviceAccess: readString(
        formData,
        'studentDeviceAccess',
      ) as UpdateEducationPlanConditionsRequest['studentDeviceAccess'],

      teacherDeviceAvailable: formData.get('teacherDeviceAvailable') === 'on',

      classroomDisplayAvailable: formData.get('classroomDisplayAvailable') === 'on',

      computerLabAvailable: formData.get('computerLabAvailable') === 'on',

      studentDigitalReadiness: readString(
        formData,
        'studentDigitalReadiness',
      ) as UpdateEducationPlanConditionsRequest['studentDigitalReadiness'],

      classSize,

      additionalNotes: readString(formData, 'additionalNotes'),
    };

    setSaveState({
      status: 'saving',
    });

    try {
      const updated = await updateEducationPlanConditions(plan.id, request);

      onUpdated(updated);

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

  return (
    <section className="rounded-[28px] border border-emerald-100 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
            Bối cảnh triển khai
          </p>

          <h2 className="mt-2 text-xl font-black text-slate-950">
            Điều kiện thực tế của lớp và nhà trường
          </h2>

          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
            Các thông tin này giúp Teaching Plan AI lựa chọn phương án tích hợp năng lực số phù hợp
            với điều kiện triển khai thực tế, thay vì đưa ra gợi ý chung chung.
          </p>
        </div>

        <span className="w-fit rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
          Đầu vào cho AI
        </span>
      </div>

      <form className="mt-6 space-y-6" onSubmit={handleSubmit}>
        <div className="grid gap-4 lg:grid-cols-2">
          <div>
            <label htmlFor="internetAccess" className="mb-2 block text-sm font-bold text-slate-800">
              Kết nối Internet
            </label>

            <select
              id="internetAccess"
              name="internetAccess"
              defaultValue={conditions?.internetAccess ?? 'STABLE'}
              disabled={!editable || saving}
              className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 disabled:bg-slate-100"
            >
              <option value="NONE">Không có Internet</option>
              <option value="LIMITED">Hạn chế / không ổn định</option>
              <option value="STABLE">Ổn định</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="studentDeviceAccess"
              className="mb-2 block text-sm font-bold text-slate-800"
            >
              Thiết bị số của học sinh
            </label>

            <select
              id="studentDeviceAccess"
              name="studentDeviceAccess"
              defaultValue={conditions?.studentDeviceAccess ?? 'SHARED'}
              disabled={!editable || saving}
              className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 disabled:bg-slate-100"
            >
              <option value="NONE">Không có</option>
              <option value="SHARED">Dùng chung theo nhóm</option>
              <option value="MOST_STUDENTS">Đa số học sinh có thiết bị</option>
              <option value="ONE_TO_ONE">Mỗi học sinh một thiết bị</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="studentDigitalReadiness"
              className="mb-2 block text-sm font-bold text-slate-800"
            >
              Mức độ sẵn sàng số của học sinh
            </label>

            <select
              id="studentDigitalReadiness"
              name="studentDigitalReadiness"
              defaultValue={conditions?.studentDigitalReadiness ?? 'MIXED'}
              disabled={!editable || saving}
              className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 disabled:bg-slate-100"
            >
              <option value="LOW">Thấp</option>
              <option value="MIXED">Không đồng đều</option>
              <option value="ADEQUATE">Đáp ứng yêu cầu cơ bản</option>
              <option value="HIGH">Tốt</option>
            </select>
          </div>

          <div>
            <label htmlFor="classSize" className="mb-2 block text-sm font-bold text-slate-800">
              Sĩ số lớp
            </label>

            <input
              id="classSize"
              name="classSize"
              type="number"
              min={1}
              max={200}
              defaultValue={conditions?.classSize ?? ''}
              disabled={!editable || saving}
              placeholder="Ví dụ: 42"
              className="h-12 w-full rounded-2xl border border-slate-200 px-4 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 disabled:bg-slate-100"
            />
          </div>
        </div>

        <fieldset>
          <legend className="text-sm font-bold text-slate-800">
            Hạ tầng và thiết bị của nhà trường
          </legend>

          <div className="mt-3 grid gap-3 md:grid-cols-3">
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
              <input
                type="checkbox"
                name="teacherDeviceAvailable"
                defaultChecked={conditions?.teacherDeviceAvailable ?? true}
                disabled={!editable || saving}
                className="mt-0.5 h-4 w-4"
              />

              <span>
                <span className="block text-sm font-bold text-slate-800">Thiết bị giáo viên</span>

                <span className="mt-1 block text-xs leading-5 text-slate-500">
                  Máy tính hoặc thiết bị số phục vụ dạy học.
                </span>
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
              <input
                type="checkbox"
                name="classroomDisplayAvailable"
                defaultChecked={conditions?.classroomDisplayAvailable ?? true}
                disabled={!editable || saving}
                className="mt-0.5 h-4 w-4"
              />

              <span>
                <span className="block text-sm font-bold text-slate-800">Máy chiếu / màn hình</span>

                <span className="mt-1 block text-xs leading-5 text-slate-500">
                  Có phương tiện trình chiếu tại lớp.
                </span>
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
              <input
                type="checkbox"
                name="computerLabAvailable"
                defaultChecked={conditions?.computerLabAvailable ?? false}
                disabled={!editable || saving}
                className="mt-0.5 h-4 w-4"
              />

              <span>
                <span className="block text-sm font-bold text-slate-800">Phòng máy tính</span>

                <span className="mt-1 block text-xs leading-5 text-slate-500">
                  Có thể bố trí học sinh thực hành tại phòng máy.
                </span>
              </span>
            </label>
          </div>
        </fieldset>

        <div>
          <label htmlFor="additionalNotes" className="mb-2 block text-sm font-bold text-slate-800">
            Điều kiện, khó khăn hoặc lưu ý khác
          </label>

          <textarea
            id="additionalNotes"
            name="additionalNotes"
            rows={4}
            maxLength={4000}
            defaultValue={conditions?.additionalNotes ?? ''}
            disabled={!editable || saving}
            placeholder="Ví dụ: Chỉ có một phòng máy; một số học sinh không có thiết bị cá nhân; Internet yếu ở một số phòng học..."
            className="w-full resize-y rounded-2xl border border-slate-200 p-4 text-sm leading-6 text-slate-800 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 disabled:bg-slate-100"
          />
        </div>

        {saveState.status === 'saved' && (
          <p
            role="status"
            className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700"
          >
            Điều kiện thực tế đã được lưu thành công.
          </p>
        )}

        {saveState.status === 'error' && (
          <p
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {saveState.message}
          </p>
        )}

        {!editable && (
          <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
            Kế hoạch đã chốt nên không thể thay đổi điều kiện thực tế.
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!editable || saving}
            className="flex h-11 items-center justify-center rounded-2xl bg-emerald-700 px-6 text-sm font-bold text-white shadow-lg shadow-emerald-700/20 transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? 'Đang lưu điều kiện...' : 'Lưu điều kiện thực tế'}
          </button>
        </div>
      </form>
    </section>
  );
}
