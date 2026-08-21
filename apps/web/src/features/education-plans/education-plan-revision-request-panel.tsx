'use client';

import type {
  EducationPlanDetail,
  EducationPlanRevisionRequest,
} from '@teaching-plan-ai/contracts';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';

import {
  createEducationPlanRevisionRequest,
  EducationPlanRequestError,
  getEducationPlanRevisionRequests,
} from './education-plan-client';

interface EducationPlanRevisionRequestPanelProps {
  readonly plan: EducationPlanDetail;
}

type RevisionRequestState =
  | { readonly status: 'loading' }
  | {
      readonly status: 'ready';
      readonly requests: readonly EducationPlanRevisionRequest[];
    }
  | {
      readonly status: 'error';
      readonly message: string;
    };

function getStatusLabel(status: EducationPlanRevisionRequest['status']): string {
  if (status === 'PENDING') {
    return 'Đang chờ xem xét';
  }

  if (status === 'APPROVED') {
    return 'Đã chấp thuận';
  }

  return 'Đã từ chối';
}

function getStatusClass(status: EducationPlanRevisionRequest['status']): string {
  if (status === 'PENDING') {
    return 'border-amber-200 bg-amber-50 text-amber-700';
  }

  if (status === 'APPROVED') {
    return 'border-emerald-200 bg-emerald-50 text-emerald-700';
  }

  return 'border-rose-200 bg-rose-50 text-rose-700';
}

function getRequestErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof EducationPlanRequestError)) {
    return fallback;
  }

  if (error.status === 401) {
    return 'Phiên đăng nhập không còn hợp lệ.';
  }

  if (error.status === 403) {
    return 'Tài khoản hiện không có quyền thực hiện yêu cầu điều chỉnh này.';
  }

  if (error.status === 409) {
    return 'Trạng thái yêu cầu hoặc kế hoạch đã thay đổi. Vui lòng tải lại trang để kiểm tra.';
  }

  return error.message.trim().length > 0 ? error.message : fallback;
}

export function EducationPlanRevisionRequestPanel({
  plan,
}: EducationPlanRevisionRequestPanelProps) {
  const router = useRouter();
  const [requestState, setRequestState] = useState<RevisionRequestState>({
    status: 'loading',
  });
  const [formOpen, setFormOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    if (plan.status !== 'FINALIZED') {
      return;
    }

    let active = true;

    void getEducationPlanRevisionRequests(plan.id)
      .then((requests) => {
        if (!active) {
          return;
        }

        setRequestState({
          status: 'ready',
          requests,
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

        setRequestState({
          status: 'error',
          message: getRequestErrorMessage(
            error,
            'Không thể tải trạng thái yêu cầu điều chỉnh. Vui lòng thử lại.',
          ),
        });
      });

    return () => {
      active = false;
    };
  }, [plan.id, plan.status, router]);

  if (plan.status !== 'FINALIZED') {
    return null;
  }

  const latestRequest =
    requestState.status === 'ready' ? (requestState.requests[0] ?? null) : null;
  const canCreateRequest =
    requestState.status === 'ready' &&
    (latestRequest === null || latestRequest.status === 'REJECTED');

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    if (submitting || !canCreateRequest) {
      return;
    }

    const normalizedReason = reason.trim();

    if (normalizedReason.length < 1) {
      setActionError('Vui lòng nhập lý do cần điều chỉnh.');
      return;
    }

    if (normalizedReason.length > 4000) {
      setActionError('Lý do điều chỉnh không được vượt quá 4000 ký tự.');
      return;
    }

    setSubmitting(true);
    setActionError('');

    try {
      const created = await createEducationPlanRevisionRequest(plan.id, {
        reason: normalizedReason,
      });

      setRequestState((current) => ({
        status: 'ready',
        requests:
          current.status === 'ready'
            ? [created, ...current.requests]
            : [created],
      }));
      setReason('');
      setFormOpen(false);
    } catch (error: unknown) {
      if (error instanceof EducationPlanRequestError && error.status === 401) {
        router.replace('/login');
        return;
      }

      setActionError(
        getRequestErrorMessage(
          error,
          'Không thể gửi yêu cầu điều chỉnh. Vui lòng thử lại.',
        ),
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="rounded-3xl border border-violet-100 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-violet-700">
            Điều chỉnh kế hoạch đã chốt
          </p>
          <h2 className="mt-2 text-xl font-black text-slate-950">Yêu cầu điều chỉnh</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            Bản đã chốt không chỉnh sửa trực tiếp. Khi cần thay đổi, giáo viên gửi lý do để Tổ
            trưởng chuyên môn xem xét.
          </p>
        </div>

        <span className="w-fit rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-600">
          Phiên bản {plan.planVersion}
        </span>
      </div>

      {requestState.status === 'loading' ? (
        <p className="mt-5 text-sm text-slate-500">Đang tải trạng thái yêu cầu...</p>
      ) : null}

      {requestState.status === 'error' ? (
        <p
          role="alert"
          className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {requestState.message}
        </p>
      ) : null}

      {latestRequest !== null ? (
        <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-bold text-slate-900">Yêu cầu gần nhất</p>
            <span
              className={`rounded-full border px-3 py-1 text-xs font-bold ${getStatusClass(
                latestRequest.status,
              )}`}
            >
              {getStatusLabel(latestRequest.status)}
            </span>
          </div>

          <div className="mt-3 text-sm leading-6 text-slate-700">
            <span className="font-semibold">Lý do đã gửi:</span> {latestRequest.reason}
          </div>

          {latestRequest.status === 'PENDING' ? (
            <p className="mt-3 text-sm text-amber-700">
              Yêu cầu đang chờ Tổ trưởng chuyên môn xem xét.
            </p>
          ) : null}

          {latestRequest.status === 'APPROVED' ? (
            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-emerald-700">
                Yêu cầu đã được chấp thuận. Bản đã chốt này vẫn được giữ nguyên.
              </p>

              {latestRequest.replacementEducationPlanId !== null ? (
                <Link
                  href={`/education-plans/${encodeURIComponent(
                    latestRequest.replacementEducationPlanId,
                  )}`}
                  className="w-fit rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-800"
                >
                  Mở bản nháp mới
                </Link>
              ) : null}
            </div>
          ) : null}

          {latestRequest.status === 'REJECTED' ? (
            <>
              <p className="mt-3 text-sm text-rose-700">
                Yêu cầu chưa được chấp thuận. Giáo viên có thể gửi yêu cầu mới nếu vẫn cần điều
                chỉnh.
              </p>

              {latestRequest.decisionNote !== null ? (
                <div className="mt-3 rounded-xl border border-rose-100 bg-white px-3 py-2.5 text-sm leading-6 text-slate-700">
                  <span className="font-semibold">Ý kiến của Tổ trưởng:</span>{' '}
                  {latestRequest.decisionNote}
                </div>
              ) : null}
            </>
          ) : null}
        </div>
      ) : requestState.status === 'ready' ? (
        <p className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
          Chưa có yêu cầu điều chỉnh cho phiên bản này.
        </p>
      ) : null}

      {canCreateRequest && !formOpen ? (
        <button
          type="button"
          onClick={() => {
            setFormOpen(true);
            setActionError('');
          }}
          className="mt-5 rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-violet-800"
        >
          Yêu cầu điều chỉnh
        </button>
      ) : null}

      {canCreateRequest && formOpen ? (
        <form className="mt-5 rounded-2xl border border-violet-100 bg-violet-50/50 p-4" onSubmit={(event) => void handleSubmit(event)}>
          <label className="block">
            <span className="text-sm font-semibold text-slate-800">Lý do cần điều chỉnh</span>
            <textarea
              value={reason}
              required
              maxLength={4000}
              rows={4}
              disabled={submitting}
              onChange={(event) => {
                setReason(event.target.value);
                setActionError('');
              }}
              placeholder="Nêu ngắn gọn nội dung cần điều chỉnh và lý do."
              className="mt-2 w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm leading-6 text-slate-900 outline-none transition focus:border-violet-500 disabled:bg-slate-100"
            />
          </label>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={submitting || reason.trim().length === 0}
              className="rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? 'Đang gửi...' : 'Gửi yêu cầu'}
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                setFormOpen(false);
                setReason('');
                setActionError('');
              }}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Hủy
            </button>
          </div>

          {actionError.length > 0 ? (
            <p role="alert" className="mt-3 text-sm font-semibold text-red-700">
              {actionError}
            </p>
          ) : null}
        </form>
      ) : null}
    </section>
  );
}
