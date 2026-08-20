'use client';

import Link from 'next/link';

import {
  educationPlanSupportedSubjectNames,
  type EducationPlan,
} from '@teaching-plan-ai/contracts';

import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';

import {
  createEducationPlan,
  deleteEducationPlan,
  EducationPlanRequestError,
  listEducationPlans,
  updateEducationPlanSummary,
} from './education-plan-client';

type ListState =
  | {
      readonly status: 'loading';
    }
  | {
      readonly status: 'ready';
      readonly plans: readonly EducationPlan[];
    }
  | {
      readonly status: 'error';
      readonly message: string;
    };

type CreateState =
  | {
      readonly status: 'idle';
    }
  | {
      readonly status: 'submitting';
    }
  | {
      readonly status: 'error';
      readonly message: string;
    };

type PlanActionState =
  | {
      readonly status: 'idle';
    }
  | {
      readonly status: 'saving' | 'deleting';
      readonly planId: string;
    }
  | {
      readonly status: 'error';
      readonly planId: string;
      readonly message: string;
    };

function getErrorMessage(error: unknown): string {
  if (!(error instanceof EducationPlanRequestError)) {
    return 'Không thể hoàn tất yêu cầu. Vui lòng thử lại.';
  }

  if (error.status === 400) {
    return 'Thông tin kế hoạch chưa hợp lệ. Vui lòng kiểm tra lại.';
  }

  if (error.status === 401) {
    return 'Phiên đăng nhập không còn hợp lệ.';
  }

  if (error.status === 403) {
    return 'Tài khoản hiện không có quyền thực hiện thao tác này.';
  }

  if (error.status >= 500) {
    return 'Dịch vụ Kế hoạch giáo dục đang tạm thời không khả dụng.';
  }

  return 'Không thể hoàn tất yêu cầu. Vui lòng thử lại.';
}

function readFormValue(formData: FormData, name: string): string {
  const value = formData.get(name);

  return typeof value === 'string' ? value : '';
}

function formatUpdatedAt(value: string): string {
  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

export function EducationPlanWorkspace() {
  const [listState, setListState] = useState<ListState>({
    status: 'loading',
  });

  const [createState, setCreateState] = useState<CreateState>({
    status: 'idle',
  });

  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [planActionState, setPlanActionState] = useState<PlanActionState>({
    status: 'idle',
  });

  useEffect(() => {
    const abortController = new AbortController();

    void listEducationPlans()
      .then((plans) => {
        if (abortController.signal.aborted) {
          return;
        }

        setListState({
          status: 'ready',
          plans,
        });
      })
      .catch((error: unknown) => {
        if (abortController.signal.aborted) {
          return;
        }

        setListState({
          status: 'error',
          message: getErrorMessage(error),
        });
      });

    return () => {
      abortController.abort();
    };
  }, []);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (createState.status === 'submitting') {
      return;
    }

    const form = event.currentTarget;
    const formData = new FormData(form);

    const gradeLevel = Number(readFormValue(formData, 'gradeLevel'));

    setCreateState({
      status: 'submitting',
    });

    try {
      const created = await createEducationPlan({
        title: readFormValue(formData, 'title'),
        academicYear: readFormValue(formData, 'academicYear'),
        subjectName: readFormValue(formData, 'subjectName'),
        gradeLevel,
      });

      setListState((current) => ({
        status: 'ready',
        plans: current.status === 'ready' ? [created, ...current.plans] : [created],
      }));

      form.reset();

      setCreateState({
        status: 'idle',
      });
    } catch (error: unknown) {
      setCreateState({
        status: 'error',
        message: getErrorMessage(error),
      });
    }
  }

  async function handleUpdateSummary(event: FormEvent<HTMLFormElement>, plan: EducationPlan) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const gradeLevel = Number(readFormValue(formData, 'gradeLevel'));

    setPlanActionState({
      status: 'saving',
      planId: plan.id,
    });

    try {
      const updated = await updateEducationPlanSummary(plan.id, {
        title: readFormValue(formData, 'title'),
        academicYear: readFormValue(formData, 'academicYear'),
        subjectName: readFormValue(formData, 'subjectName'),
        gradeLevel,
      });

      setListState((current) => ({
        status: 'ready',
        plans:
          current.status === 'ready'
            ? current.plans.map((item) => (item.id === updated.id ? updated : item))
            : [updated],
      }));

      setEditingPlanId(null);
      setPlanActionState({
        status: 'idle',
      });
    } catch (error: unknown) {
      setPlanActionState({
        status: 'error',
        planId: plan.id,
        message: getErrorMessage(error),
      });
    }
  }

  async function handleDelete(plan: EducationPlan) {
    const confirmed = window.confirm(
      `Xóa bản nháp "${plan.title}"? Thao tác này không thể hoàn tác.`,
    );

    if (!confirmed) {
      return;
    }

    setPlanActionState({
      status: 'deleting',
      planId: plan.id,
    });

    try {
      await deleteEducationPlan(plan.id);

      setListState((current) => ({
        status: 'ready',
        plans:
          current.status === 'ready' ? current.plans.filter((item) => item.id !== plan.id) : [],
      }));

      if (editingPlanId === plan.id) {
        setEditingPlanId(null);
      }

      setPlanActionState({
        status: 'idle',
      });
    } catch (error: unknown) {
      setPlanActionState({
        status: 'error',
        planId: plan.id,
        message: getErrorMessage(error),
      });
    }
  }

  const submitting = createState.status === 'submitting';

  return (
    <div className="space-y-6">
      <section className="rounded-[28px] border border-blue-100 bg-[linear-gradient(135deg,#eff6ff_0%,#ffffff_58%,#eef2ff_100%)] p-6 shadow-sm sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700">
          Không gian giáo viên
        </p>

        <h1 className="mt-2 text-3xl font-black tracking-[-0.035em] text-slate-950">
          Kế hoạch giáo dục
        </h1>

        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
          Tạo và quản lý kế hoạch giáo dục cá nhân trước khi phân tích, tích hợp năng lực số và xuất
          bản Word.
        </p>
      </section>

      <section className="grid gap-6 xl:grid-cols-[420px_minmax(0,1fr)]">
        <article className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700">
            Kế hoạch mới
          </p>

          <h2 className="mt-2 text-xl font-black text-slate-950">Tạo Kế hoạch giáo dục</h2>

          <form className="mt-6 space-y-4" onSubmit={handleCreate}>
            <div>
              <label htmlFor="title" className="mb-2 block text-sm font-bold text-slate-800">
                Tên kế hoạch
              </label>

              <input
                id="title"
                name="title"
                required
                maxLength={240}
                disabled={submitting}
                className="h-12 w-full rounded-2xl border border-slate-200 px-4 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:bg-slate-50"
                placeholder="Ví dụ: Kế hoạch giáo dục môn Tin học lớp 6"
              />
            </div>

            <div>
              <label htmlFor="academicYear" className="mb-2 block text-sm font-bold text-slate-800">
                Năm học
              </label>

              <input
                id="academicYear"
                name="academicYear"
                required
                maxLength={9}
                defaultValue="2026-2027"
                disabled={submitting}
                className="h-12 w-full rounded-2xl border border-slate-200 px-4 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:bg-slate-50"
              />
            </div>

            <div>
              <label htmlFor="subjectName" className="mb-2 block text-sm font-bold text-slate-800">
                Môn học
              </label>

              <select
                id="subjectName"
                name="subjectName"
                required
                defaultValue=""
                disabled={submitting}
                className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:bg-slate-50"
              >
                <option value="" disabled>
                  Chọn môn học
                </option>
                {educationPlanSupportedSubjectNames.map((subjectName) => (
                  <option key={subjectName} value={subjectName}>
                    {subjectName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="gradeLevel" className="mb-2 block text-sm font-bold text-slate-800">
                Khối lớp
              </label>

              <select
                id="gradeLevel"
                name="gradeLevel"
                required
                defaultValue="6"
                disabled={submitting}
                className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:bg-slate-50"
              >
                {Array.from({ length: 12 }, (_, index) => index + 1).map((grade) => (
                  <option key={grade} value={grade}>
                    Khối {grade}
                  </option>
                ))}
              </select>
            </div>

            {createState.status === 'error' && (
              <p
                role="alert"
                className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700"
              >
                {createState.message}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex h-12 w-full items-center justify-center rounded-2xl bg-blue-700 px-5 text-sm font-bold text-white shadow-lg shadow-blue-700/20 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Đang lưu kế hoạch...' : 'Tạo kế hoạch'}
            </button>
          </form>
        </article>

        <article className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-violet-700">
                Hồ sơ của tôi
              </p>

              <h2 className="mt-2 text-xl font-black text-slate-950">
                Danh sách Kế hoạch giáo dục
              </h2>
            </div>

            {listState.status === 'ready' && (
              <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600">
                {listState.plans.length} kế hoạch
              </span>
            )}
          </div>

          {listState.status === 'loading' && (
            <div className="mt-6 rounded-2xl bg-slate-50 p-5 text-sm text-slate-500">
              Đang tải danh sách kế hoạch...
            </div>
          )}

          {listState.status === 'error' && (
            <div
              role="alert"
              className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              {listState.message}
            </div>
          )}

          {listState.status === 'ready' && listState.plans.length === 0 && (
            <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center">
              <p className="text-sm font-bold text-slate-800">Chưa có Kế hoạch giáo dục</p>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Tạo kế hoạch đầu tiên bằng biểu mẫu bên trái.
              </p>
            </div>
          )}

          {listState.status === 'ready' && listState.plans.length > 0 && (
            <div className="mt-6 space-y-3">
              {listState.plans.map((plan) => {
                const editing = editingPlanId === plan.id;
                const saving =
                  planActionState.status === 'saving' && planActionState.planId === plan.id;
                const deleting =
                  planActionState.status === 'deleting' && planActionState.planId === plan.id;
                const busy = saving || deleting;
                const actionError =
                  planActionState.status === 'error' && planActionState.planId === plan.id
                    ? planActionState.message
                    : null;

                return (
                  <article
                    key={plan.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4"
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div className="min-w-0">
                        <h3 className="font-bold text-slate-950">{plan.title}</h3>

                        <p className="mt-2 text-sm text-slate-600">
                          {plan.subjectName} · Khối {plan.gradeLevel} · Năm học {plan.academicYear}
                        </p>

                        <p className="mt-2 text-xs text-slate-400">
                          Cập nhật: {formatUpdatedAt(plan.updatedAt)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="w-fit shrink-0 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-700">
                          {plan.status === 'DRAFT' ? 'Bản nháp' : 'Đã chốt'}
                        </span>

                        <Link
                          href={'/education-plans/' + plan.id}
                          className="w-fit shrink-0 rounded-xl bg-blue-700 px-3 py-2 text-xs font-bold text-white transition hover:bg-blue-800"
                        >
                          Mở nội dung
                        </Link>

                        {plan.status === 'DRAFT' && (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                setEditingPlanId(editing ? null : plan.id);
                                setPlanActionState({
                                  status: 'idle',
                                });
                              }}
                              className="rounded-xl border border-blue-200 bg-white px-3 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {editing ? 'Đóng' : 'Sửa'}
                            </button>

                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                void handleDelete(plan);
                              }}
                              className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {deleting ? 'Đang xóa...' : 'Xóa'}
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {editing && plan.status === 'DRAFT' && (
                      <form
                        className="mt-4 grid gap-3 rounded-2xl border border-blue-100 bg-white p-4 md:grid-cols-2"
                        onSubmit={(event) => {
                          void handleUpdateSummary(event, plan);
                        }}
                      >
                        <label className="text-xs font-bold text-slate-700">
                          Tên kế hoạch
                          <input
                            name="title"
                            required
                            maxLength={240}
                            defaultValue={plan.title}
                            disabled={busy}
                            className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal text-slate-900 outline-none focus:border-blue-500"
                          />
                        </label>

                        <label className="text-xs font-bold text-slate-700">
                          Năm học
                          <input
                            name="academicYear"
                            required
                            maxLength={9}
                            defaultValue={plan.academicYear}
                            disabled={busy}
                            className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal text-slate-900 outline-none focus:border-blue-500"
                          />
                        </label>

                        <label className="text-xs font-bold text-slate-700">
                          Môn học
                          <select
                            name="subjectName"
                            required
                            defaultValue={plan.subjectName}
                            disabled={busy}
                            className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-900 outline-none focus:border-blue-500"
                          >
                            {!educationPlanSupportedSubjectNames.some(
                              (subjectName) => subjectName === plan.subjectName,
                            ) ? (
                              <option value={plan.subjectName}>{plan.subjectName} (đã lưu)</option>
                            ) : null}
                            {educationPlanSupportedSubjectNames.map((subjectName) => (
                              <option key={subjectName} value={subjectName}>
                                {subjectName}
                              </option>
                            ))}
                          </select>
                        </label>

                        <label className="text-xs font-bold text-slate-700">
                          Khối lớp
                          <select
                            name="gradeLevel"
                            required
                            defaultValue={String(plan.gradeLevel)}
                            disabled={busy}
                            className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-900 outline-none focus:border-blue-500"
                          >
                            {Array.from({ length: 12 }, (_, index) => index + 1).map((grade) => (
                              <option key={grade} value={grade}>
                                Khối {grade}
                              </option>
                            ))}
                          </select>
                        </label>

                        <div className="flex flex-wrap gap-2 md:col-span-2">
                          <button
                            type="submit"
                            disabled={busy}
                            className="rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                          </button>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              setEditingPlanId(null);
                              setPlanActionState({
                                status: 'idle',
                              });
                            }}
                            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            Hủy
                          </button>
                        </div>
                      </form>
                    )}

                    {actionError !== null && (
                      <p
                        role="alert"
                        className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
                      >
                        {actionError}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </article>
      </section>
    </div>
  );
}
