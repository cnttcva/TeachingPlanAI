'use client';

import type {
  SubjectGroupPlanAggregationGroup,
  SubjectGroupPlanAggregationPreview,
  SubjectGroupPlanDetail,
  SubjectGroupPlanWorkspaceContext,
  SubjectGroupPl3SourceCandidate,
} from '@teaching-plan-ai/contracts';

import type { FormEvent } from 'react';
import { useCallback, useEffect, useState } from 'react';

import { EducationPlanRevisionReviewPanel } from '@/features/education-plans/education-plan-revision-review-panel';
import {
  addSubjectGroupPlanSource,
  createSubjectGroupPlan,
  getSubjectGroupPlanAggregation,
  getSubjectGroupPlanDetail,
  getSubjectGroupPlanWorkspaceContext,
  listSubjectGroupPlanSourceCandidates,
  resolveSubjectGroupPlanConflict,
  SubjectGroupPlanRequestError,
} from '@/features/subject-group-plans/subject-group-plan-client';
import { SubjectGroupPlanPl1Editor } from '@/features/subject-group-plans/subject-group-plan-pl1-editor';

const defaultAcademicYear = '2026-2027';

interface WorkspaceData {
  readonly context: SubjectGroupPlanWorkspaceContext;
  readonly candidates: readonly SubjectGroupPl3SourceCandidate[];
  readonly detail: SubjectGroupPlanDetail | null;
  readonly aggregation: SubjectGroupPlanAggregationPreview | null;
}

type WorkspaceState =
  | {
      readonly status: 'loading';
    }
  | {
      readonly status: 'ready';
      readonly data: WorkspaceData;
    }
  | {
      readonly status: 'error';
      readonly message: string;
    };

async function fetchWorkspaceData(academicYear: string): Promise<WorkspaceData> {
  const context = await getSubjectGroupPlanWorkspaceContext(academicYear);

  const candidates = await listSubjectGroupPlanSourceCandidates(
    context.subjectGroup.id,
    academicYear,
  );

  if (context.plan === null) {
    return {
      context,
      candidates,
      detail: null,
      aggregation: null,
    };
  }

  const [detail, aggregation] = await Promise.all([
    getSubjectGroupPlanDetail(context.plan.id),
    getSubjectGroupPlanAggregation(context.plan.id),
  ]);

  return {
    context,
    candidates,
    detail,
    aggregation,
  };
}

function getErrorMessage(error: unknown): string {
  if (!(error instanceof SubjectGroupPlanRequestError)) {
    return 'Không thể hoàn tất yêu cầu Phụ lục I. Vui lòng thử lại.';
  }

  if (error.status === 401) {
    return 'Phiên đăng nhập không còn hợp lệ.';
  }

  if (error.status === 403) {
    return 'Tài khoản hiện không có quyền Tổ trưởng chuyên môn đối với tổ này.';
  }

  if (error.status === 409) {
    return error.message;
  }

  if (error.status >= 500) {
    return 'Dịch vụ Phụ lục I đang tạm thời không khả dụng.';
  }

  return error.message;
}

function formatDateTime(value: string): string {
  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

function aggregationStatusLabel(status: SubjectGroupPlanAggregationPreview['status']): string {
  switch (status) {
    case 'EMPTY':
      return 'Chưa có nguồn';
    case 'READY':
      return 'Sẵn sàng';
    case 'CONFLICT':
      return 'Cần xử lý xung đột';
  }
}

function aggregationStatusClass(status: SubjectGroupPlanAggregationPreview['status']): string {
  switch (status) {
    case 'READY':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700';
    case 'CONFLICT':
      return 'border-red-200 bg-red-50 text-red-700';
    case 'EMPTY':
      return 'border-slate-200 bg-slate-50 text-slate-600';
  }
}

function groupStatusLabel(group: SubjectGroupPlanAggregationGroup): string {
  if (group.status === 'SINGLE') {
    return 'Một nguồn';
  }

  if (group.status === 'IDENTICAL') {
    return 'Phân phối chương trình trùng khớp';
  }

  return group.resolution === undefined ? 'Cần chọn phương án làm cơ sở' : 'Đã xử lý xung đột';
}

function groupStatusClass(group: SubjectGroupPlanAggregationGroup): string {
  if (group.status === 'SINGLE') {
    return 'border-blue-200 bg-blue-50 text-blue-700';
  }

  if (group.status === 'IDENTICAL') {
    return 'border-emerald-200 bg-emerald-50 text-emerald-700';
  }

  if (group.resolution !== undefined) {
    return 'border-violet-200 bg-violet-50 text-violet-700';
  }

  return 'border-red-200 bg-red-50 text-red-700';
}

export default function SubjectGroupPlansPage() {
  const [yearInput, setYearInput] = useState(defaultAcademicYear);

  const [state, setState] = useState<WorkspaceState>({
    status: 'loading',
  });

  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadWorkspace = useCallback(async (academicYear: string) => {
    setState({
      status: 'loading',
    });

    setActionError(null);

    try {
      const data = await fetchWorkspaceData(academicYear);

      setState({
        status: 'ready',
        data,
      });
    } catch (error: unknown) {
      setState({
        status: 'error',
        message: getErrorMessage(error),
      });
    }
  }, []);

  useEffect(() => {
    let active = true;

    void fetchWorkspaceData(defaultAcademicYear)
      .then((data) => {
        if (!active) {
          return;
        }

        setState({
          status: 'ready',
          data,
        });
      })
      .catch((error: unknown) => {
        if (!active) {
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
  }, []);

  async function refreshCurrentWorkspace() {
    if (state.status !== 'ready') {
      return;
    }

    await loadWorkspace(state.data.context.academicYear);
  }

  async function handleCreatePlan() {
    if (state.status !== 'ready' || state.data.context.plan !== null || busyAction !== null) {
      return;
    }

    setBusyAction('create');
    setActionError(null);

    try {
      await createSubjectGroupPlan({
        subjectGroupId: state.data.context.subjectGroup.id,
        academicYear: state.data.context.academicYear,
      });

      await loadWorkspace(state.data.context.academicYear);
    } catch (error: unknown) {
      setActionError(getErrorMessage(error));
    } finally {
      setBusyAction(null);
    }
  }

  async function handleAddSource(educationPlanId: string) {
    if (
      state.status !== 'ready' ||
      state.data.context.plan === null ||
      state.data.context.plan.status !== 'DRAFT' ||
      busyAction !== null
    ) {
      return;
    }

    setBusyAction(`source:${educationPlanId}`);
    setActionError(null);

    try {
      await addSubjectGroupPlanSource(state.data.context.plan.id, {
        educationPlanId,
      });

      await loadWorkspace(state.data.context.academicYear);
    } catch (error: unknown) {
      setActionError(getErrorMessage(error));
    } finally {
      setBusyAction(null);
    }
  }

  async function handleResolveConflict(
    group: SubjectGroupPlanAggregationGroup,
    educationPlanId: string,
  ) {
    if (
      state.status !== 'ready' ||
      state.data.context.plan === null ||
      state.data.context.plan.status !== 'DRAFT' ||
      group.status !== 'CONFLICT' ||
      busyAction !== null
    ) {
      return;
    }

    setBusyAction(`resolution:${group.subjectName}:${group.gradeLevel}:${educationPlanId}`);
    setActionError(null);

    try {
      await resolveSubjectGroupPlanConflict(state.data.context.plan.id, {
        subjectName: group.subjectName,
        gradeLevel: group.gradeLevel,
        selectedEducationPlanId: educationPlanId,
      });

      await loadWorkspace(state.data.context.academicYear);
    } catch (error: unknown) {
      setActionError(getErrorMessage(error));
    } finally {
      setBusyAction(null);
    }
  }

  function handleAcademicYearSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const academicYear = yearInput.trim();

    if (academicYear.length === 0 || busyAction !== null) {
      return;
    }

    void loadWorkspace(academicYear);
  }

  const data = state.status === 'ready' ? state.data : null;

  const selectedSourceIds = new Set(
    data?.detail?.sources.map((source) => source.educationPlanId) ?? [],
  );

  return (
    <div className="space-y-6">
      <section className="rounded-[28px] border border-violet-100 bg-[linear-gradient(135deg,#f5f3ff_0%,#ffffff_55%,#eff6ff_100%)] p-6 shadow-sm sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-violet-700">
          Không gian Tổ trưởng chuyên môn
        </p>

        <div className="mt-2 flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
          <div>
            <h1 className="text-3xl font-black tracking-[-0.035em] text-slate-950">Phụ lục I</h1>

            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
              Tổng hợp các Phụ lục III đã chốt của giáo viên trong tổ chuyên môn; đối chiếu các
              phương án phân phối chương trình và để Tổ trưởng xử lý những trường hợp khác biệt
              trước khi hoàn thiện Phụ lục I.
            </p>
          </div>

          <form className="flex w-full max-w-sm gap-2" onSubmit={handleAcademicYearSubmit}>
            <label className="min-w-0 flex-1">
              <span className="sr-only">Năm học</span>
              <input
                value={yearInput}
                maxLength={9}
                disabled={busyAction !== null}
                onChange={(event) => {
                  setYearInput(event.target.value);
                }}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800 outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                aria-label="Năm học"
              />
            </label>

            <button
              type="submit"
              disabled={busyAction !== null}
              className="h-11 rounded-xl bg-violet-700 px-4 text-xs font-bold text-white transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Tải năm học
            </button>
          </form>
        </div>
      </section>

      <EducationPlanRevisionReviewPanel />

      {state.status === 'loading' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-sm text-slate-500 shadow-sm">
          Đang tải dữ liệu Phụ lục I...
        </div>
      )}

      {state.status === 'error' && (
        <div
          role="alert"
          className="rounded-3xl border border-red-200 bg-red-50 p-5 text-sm leading-6 text-red-700"
        >
          <p className="font-bold">Không thể mở không gian Phụ lục I</p>
          <p className="mt-1">{state.message}</p>
        </div>
      )}

      {data !== null && (
        <>
          <section className="grid gap-4 md:grid-cols-3">
            <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                Tổ chuyên môn
              </p>
              <p className="mt-2 text-lg font-black text-slate-950">
                {data.context.subjectGroup.name}
              </p>
            </article>

            <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Năm học</p>
              <p className="mt-2 text-lg font-black text-slate-950">{data.context.academicYear}</p>
            </article>

            <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                Trạng thái PL I
              </p>

              <p className="mt-2 text-lg font-black text-slate-950">
                {data.context.plan === null
                  ? 'Chưa tạo'
                  : data.context.plan.status === 'DRAFT'
                    ? 'Bản nháp'
                    : 'Đã chốt'}
              </p>
            </article>
          </section>

          <section className="rounded-2xl border border-blue-100 bg-blue-50/70 px-4 py-4 text-sm leading-6 text-slate-600">
            <span className="font-bold text-blue-800">Quy trình thực hiện: </span>
            Chọn Phụ lục III nguồn → xử lý khác biệt nếu có → nạp dữ liệu vào bản nháp → rà soát
            Yêu cầu cần đạt → lưu → chốt Phụ lục I → xuất Word.
          </section>

          {data.context.plan === null && (
            <section className="rounded-[28px] border border-blue-200 bg-blue-50/70 p-6">
              <h2 className="text-xl font-black text-slate-950">
                Chưa có Phụ lục I cho năm học này
              </h2>

              <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
                Hệ thống đã xác định tổ chuyên môn của tài khoản. Tạo bản nháp Phụ lục I để bắt đầu
                lựa chọn các Phụ lục III đã chốt.
              </p>

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => {
                  void handleCreatePlan();
                }}
                className="mt-5 rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busyAction === 'create' ? 'Đang tạo...' : 'Tạo Phụ lục I'}
              </button>
            </section>
          )}

          {actionError !== null && (
            <div
              role="alert"
              className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {actionError}
            </div>
          )}

          {data.context.plan !== null && (
            <>
              <section className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700">
                      Nguồn Phụ lục III
                    </p>

                    <h2 className="mt-2 text-xl font-black text-slate-950">
                      Kế hoạch giáo dục đã chốt trong tổ
                    </h2>

                    <p className="mt-2 text-sm leading-6 text-slate-500">
                      Chỉ những Phụ lục III đủ điều kiện và thuộc đúng tổ chuyên môn mới xuất hiện
                      tại đây.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => {
                      void refreshCurrentWorkspace();
                    }}
                    className="w-fit rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    Làm mới
                  </button>
                </div>

                {data.candidates.length === 0 && (
                  <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-500">
                    Chưa có Phụ lục III đã chốt đủ điều kiện để đưa vào Phụ lục I.
                  </div>
                )}

                {data.candidates.length > 0 && (
                  <div className="mt-5 space-y-3">
                    {data.candidates.map((candidate) => {
                      const selected = selectedSourceIds.has(candidate.educationPlanId);
                      const adding = busyAction === `source:${candidate.educationPlanId}`;

                      return (
                        <article
                          key={candidate.educationPlanId}
                          className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 lg:flex-row lg:items-center"
                        >
                          <div className="min-w-0">
                            <h3 className="font-bold text-slate-950">{candidate.title}</h3>

                            <p className="mt-1 text-sm text-slate-600">
                              {candidate.subjectName} · Khối {candidate.gradeLevel} ·{' '}
                              {candidate.teacherName}
                            </p>

                            <p className="mt-1 text-xs text-slate-400">
                              Đã chốt: {formatDateTime(candidate.sourceFinalizedAt)}
                            </p>
                          </div>

                          {selected ? (
                            <span className="w-fit rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
                              Đã chọn
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={
                                data.context.plan?.status !== 'DRAFT' || busyAction !== null
                              }
                              onClick={() => {
                                void handleAddSource(candidate.educationPlanId);
                              }}
                              className="w-fit rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {adding ? 'Đang thêm...' : 'Đưa vào PL I'}
                            </button>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>

              {data.aggregation !== null && (
                <section className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.14em] text-violet-700">
                        Tổng hợp Phụ lục I
                      </p>

                      <h2 className="mt-2 text-xl font-black text-slate-950">
                        Kết quả tổng hợp Phụ lục I
                      </h2>
                    </div>

                    <span
                      className={`w-fit rounded-full border px-3 py-1.5 text-xs font-bold ${aggregationStatusClass(
                        data.aggregation.status,
                      )}`}
                    >
                      {aggregationStatusLabel(data.aggregation.status)}
                    </span>
                  </div>

                  {data.aggregation.groups.length === 0 && (
                    <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-500">
                      Chưa có nguồn nào được chọn vào Phụ lục I.
                    </div>
                  )}

                  {data.aggregation.groups.length > 0 && (
                    <div className="mt-5 space-y-5">
                      {data.aggregation.groups.map((group) => (
                        <article
                          key={`${group.subjectName}:${group.gradeLevel}`}
                          className="rounded-3xl border border-slate-200 p-5"
                        >
                          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                            <div>
                              <h3 className="text-lg font-black text-slate-950">
                                {group.subjectName} · Khối {group.gradeLevel}
                              </h3>

                              <p className="mt-1 text-sm text-slate-500">
                                {group.sources.length} nguồn Phụ lục III
                              </p>
                            </div>

                            <span
                              className={`w-fit rounded-full border px-3 py-1.5 text-xs font-bold ${groupStatusClass(
                                group,
                              )}`}
                            >
                              {groupStatusLabel(group)}
                            </span>
                          </div>

                          {group.status === 'CONFLICT' && group.resolution === undefined && (
                            <p className="mt-4 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700">
                              Các phương án phân phối chương trình có khác biệt. Hệ thống không tự quyết định; Tổ
                              trưởng phải chọn phương án phân phối chương trình làm cơ sở.
                            </p>
                          )}

                          {group.status === 'CONFLICT' && group.resolution !== undefined && (
                            <p className="mt-4 rounded-2xl border border-violet-100 bg-violet-50 px-4 py-3 text-sm leading-6 text-violet-700">
                              Xung đột đã được Tổ trưởng xử lý. Phương án được chọn sẽ dùng làm cơ sở phân phối chương trình;
                              dữ liệu từ các nguồn khác vẫn được giữ để tổng hợp.
                            </p>
                          )}

                          <div className="mt-4 space-y-2">
                            {group.sources.map((source) => {
                              const distributionBaseline =
                                group.resolution?.selectedEducationPlanId ===
                                source.educationPlanId;

                              const resolving =
                                busyAction ===
                                `resolution:${group.subjectName}:${group.gradeLevel}:${source.educationPlanId}`;

                              return (
                                <div
                                  key={source.educationPlanId}
                                  className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 md:flex-row md:items-center"
                                >
                                  <div className="min-w-0">
                                    <p className="font-bold text-slate-900">{source.title}</p>
                                    <p className="mt-1 text-xs text-slate-500">
                                      Đã chốt {formatDateTime(source.sourceFinalizedAt)}
                                    </p>
                                  </div>

                                  {distributionBaseline && (
                                    <span className="w-fit rounded-full border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-bold text-violet-700">
                                      Phương án làm cơ sở
                                    </span>
                                  )}

                                  {group.status === 'CONFLICT' &&
                                    data.context.plan?.status === 'DRAFT' &&
                                    !distributionBaseline && (
                                      <button
                                        type="button"
                                        disabled={busyAction !== null}
                                        onClick={() => {
                                          void handleResolveConflict(group, source.educationPlanId);
                                        }}
                                        className="w-fit rounded-xl border border-violet-200 bg-white px-4 py-2 text-xs font-bold text-violet-700 transition hover:bg-violet-50 disabled:cursor-not-allowed disabled:opacity-50"
                                      >
                                        {resolving ? 'Đang chọn...' : 'Chọn làm phương án cơ sở'}
                                      </button>
                                    )}
                                </div>
                              );
                            })}
                          </div>
                        </article>
                      ))}
                    </div>
                  )}

                  {data.context.plan.status === 'FINALIZED' ? (
                    <div className="mt-6 flex flex-col justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-4 sm:flex-row sm:items-center">
                      <p className="text-xs leading-5 text-emerald-700">
                        Tệp Word được tạo trực tiếp từ nội dung Phụ lục I đã chốt và đã lưu trên hệ thống.
                      </p>

                      <a
                        href={`/api/subject-group-plans/${encodeURIComponent(data.context.plan.id)}/exports/pl1.docx`}
                        className="w-fit rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-800"
                      >
                        Xuất Word Phụ lục I
                      </a>
                    </div>
                  ) : (
                    <div className="mt-6 rounded-2xl border border-amber-100 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-700">
                      Hoàn thiện và chốt Phụ lục I trước khi xuất Word.
                    </div>
                  )}
                </section>
              )}

              {data.aggregation !== null && (
                <SubjectGroupPlanPl1Editor
                  plan={data.context.plan}
                  aggregation={data.aggregation}
                  onFinalized={refreshCurrentWorkspace}
                />
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
