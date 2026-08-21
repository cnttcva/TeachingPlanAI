'use client';

import type { EducationPlanRevisionPendingItem } from '@teaching-plan-ai/contracts';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import {
  decideEducationPlanRevisionRequest,
  EducationPlanRevisionLeaderRequestError,
  listPendingEducationPlanRevisionRequests,
} from './education-plan-revision-leader-client';

type PendingState =
  | { readonly status: 'loading' }
  | {
      readonly status: 'ready';
      readonly items: readonly EducationPlanRevisionPendingItem[];
    }
  | {
      readonly status: 'error';
      readonly message: string;
    };

function getErrorMessage(error: unknown): string {
  if (!(error instanceof EducationPlanRevisionLeaderRequestError)) {
    return 'Không thể tải hoặc xử lý yêu cầu điều chỉnh. Vui lòng thử lại.';
  }

  if (error.status === 401) {
    return 'Phiên đăng nhập không còn hợp lệ.';
  }

  if (error.status === 403) {
    return 'Tài khoản hiện không có quyền Tổ trưởng chuyên môn đối với yêu cầu này.';
  }

  if (error.status === 409) {
    return error.message;
  }

  if (error.status >= 500) {
    return 'Dịch vụ yêu cầu điều chỉnh đang tạm thời không khả dụng.';
  }

  return error.message;
}

export function EducationPlanRevisionReviewPanel() {
  const router = useRouter();
  const [state, setState] = useState<PendingState>({ status: 'loading' });
  const [busyRequestId, setBusyRequestId] = useState<string | null>(null);
  const [rejectingRequestId, setRejectingRequestId] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    let active = true;

    void listPendingEducationPlanRevisionRequests()
      .then((items) => {
        if (!active) {
          return;
        }

        setState({
          status: 'ready',
          items,
        });
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }

        if (
          error instanceof EducationPlanRevisionLeaderRequestError &&
          error.status === 401
        ) {
          router.replace('/login');
          return;
        }

        setState({
          status: 'error',
          message: getErrorMessage(error),
        });
      });

    return () => {
      active = false;
    };
  }, [router]);

  async function handleRefresh(): Promise<void> {
    if (busyRequestId !== null) {
      return;
    }

    setState({ status: 'loading' });

    try {
      const items = await listPendingEducationPlanRevisionRequests();
      setState({
        status: 'ready',
        items,
      });
    } catch (error: unknown) {
      if (
        error instanceof EducationPlanRevisionLeaderRequestError &&
        error.status === 401
      ) {
        router.replace('/login');
        return;
      }

      setState({
        status: 'error',
        message: getErrorMessage(error),
      });
    }
  }

  function removeReviewedRequest(requestId: string): void {
    setState((current) => {
      if (current.status !== 'ready') {
        return current;
      }

      return {
        status: 'ready',
        items: current.items.filter((item) => item.request.id !== requestId),
      };
    });
  }

  async function handleApprove(item: EducationPlanRevisionPendingItem): Promise<void> {
    if (busyRequestId !== null) {
      return;
    }

    setBusyRequestId(item.request.id);
    setActionError('');
    setActionMessage('');

    try {
      await decideEducationPlanRevisionRequest(item.request.id, {
        action: 'APPROVE',
      });

      removeReviewedRequest(item.request.id);
      setRejectingRequestId(null);
      setRejectNote('');
      setActionMessage(
        `Đã chấp thuận yêu cầu của ${item.requester.displayName}. Hệ thống đã tạo bản nháp mới cho giáo viên; Phụ lục I không tự thay đổi.`,
      );
    } catch (error: unknown) {
      if (
        error instanceof EducationPlanRevisionLeaderRequestError &&
        error.status === 401
      ) {
        router.replace('/login');
        return;
      }

      setActionError(getErrorMessage(error));
    } finally {
      setBusyRequestId(null);
    }
  }

  async function handleReject(item: EducationPlanRevisionPendingItem): Promise<void> {
    if (busyRequestId !== null) {
      return;
    }

    const decisionNote = rejectNote.trim();

    if (decisionNote.length === 0) {
      setActionError('Từ chối yêu cầu bắt buộc phải ghi lý do.');
      return;
    }

    if (decisionNote.length > 4000) {
      setActionError('Lý do từ chối không được vượt quá 4000 ký tự.');
      return;
    }

    setBusyRequestId(item.request.id);
    setActionError('');
    setActionMessage('');

    try {
      await decideEducationPlanRevisionRequest(item.request.id, {
        action: 'REJECT',
        decisionNote,
      });

      removeReviewedRequest(item.request.id);
      setRejectingRequestId(null);
      setRejectNote('');
      setActionMessage(`Đã từ chối yêu cầu của ${item.requester.displayName}.`);
    } catch (error: unknown) {
      if (
        error instanceof EducationPlanRevisionLeaderRequestError &&
        error.status === 401
      ) {
        router.replace('/login');
        return;
      }

      setActionError(getErrorMessage(error));
    } finally {
      setBusyRequestId(null);
    }
  }

  return (
    <section className="rounded-[28px] border border-violet-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-violet-700">
            Yêu cầu điều chỉnh PL III
          </p>
          <h2 className="mt-2 text-xl font-black text-slate-950">
            Giáo viên đang chờ Tổ trưởng xem xét
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            Chấp thuận sẽ tạo một bản nháp mới cho giáo viên. Bản đã chốt vẫn giữ nguyên và Phụ
            lục I không tự thay đổi.
          </p>
        </div>

        <button
          type="button"
          disabled={busyRequestId !== null || state.status === 'loading'}
          onClick={() => {
            void handleRefresh();
          }}
          className="w-fit rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Làm mới
        </button>
      </div>

      {actionMessage.length > 0 ? (
        <p className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {actionMessage}
        </p>
      ) : null}

      {actionError.length > 0 ? (
        <p
          role="alert"
          className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {actionError}
        </p>
      ) : null}

      {state.status === 'loading' ? (
        <p className="mt-5 text-sm text-slate-500">Đang tải yêu cầu điều chỉnh...</p>
      ) : null}

      {state.status === 'error' ? (
        <div
          role="alert"
          className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {state.message}
        </div>
      ) : null}

      {state.status === 'ready' && state.items.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-500">
          Không có yêu cầu điều chỉnh PL III đang chờ xem xét.
        </div>
      ) : null}

      {state.status === 'ready' && state.items.length > 0 ? (
        <div className="mt-5 space-y-4">
          {state.items.map((item) => {
            const busy = busyRequestId === item.request.id;
            const rejecting = rejectingRequestId === item.request.id;

            return (
              <article
                key={item.request.id}
                className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5"
              >
                <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-start">
                  <div className="min-w-0">
                    <h3 className="font-black text-slate-950">{item.requester.displayName}</h3>
                    <p className="mt-1 text-sm font-semibold text-slate-700">
                      {item.sourcePlan.subjectName} · Khối {item.sourcePlan.gradeLevel} · Phiên bản{' '}
                      {item.sourcePlan.planVersion}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">{item.sourcePlan.title}</p>
                  </div>

                  <span className="w-fit rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700">
                    Đang chờ xem xét
                  </span>
                </div>

                <div className="mt-4 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm leading-6 text-slate-700">
                  <span className="font-semibold">Lý do giáo viên đề nghị:</span>{' '}
                  {item.request.reason}
                </div>

                {!rejecting ? (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busyRequestId !== null}
                      onClick={() => {
                        void handleApprove(item);
                      }}
                      className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {busy ? 'Đang xử lý...' : 'Chấp thuận'}
                    </button>
                    <button
                      type="button"
                      disabled={busyRequestId !== null}
                      onClick={() => {
                        setRejectingRequestId(item.request.id);
                        setRejectNote('');
                        setActionError('');
                        setActionMessage('');
                      }}
                      className="rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-sm font-bold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Từ chối
                    </button>
                  </div>
                ) : (
                  <div className="mt-4 rounded-2xl border border-rose-100 bg-rose-50/60 p-4">
                    <label className="block">
                      <span className="text-sm font-semibold text-slate-800">
                        Lý do từ chối
                      </span>
                      <textarea
                        value={rejectNote}
                        required
                        maxLength={4000}
                        rows={3}
                        disabled={busyRequestId !== null}
                        onChange={(event) => {
                          setRejectNote(event.target.value);
                          setActionError('');
                        }}
                        placeholder="Nêu rõ lý do để giáo viên biết và xử lý tiếp."
                        className="mt-2 w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm leading-6 text-slate-900 outline-none transition focus:border-rose-400 disabled:bg-slate-100"
                      />
                    </label>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busyRequestId !== null || rejectNote.trim().length === 0}
                        onClick={() => {
                          void handleReject(item);
                        }}
                        className="rounded-xl bg-rose-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-rose-800 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {busy ? 'Đang xử lý...' : 'Xác nhận từ chối'}
                      </button>
                      <button
                        type="button"
                        disabled={busyRequestId !== null}
                        onClick={() => {
                          setRejectingRequestId(null);
                          setRejectNote('');
                          setActionError('');
                        }}
                        className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Hủy
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
