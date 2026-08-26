'use client';

import type {
  EducationPlanDetail,
  EducationPlanPedagogicalReviewRun,
  EducationPlanPedagogicalReviewTarget,
  EducationPlanPedagogicalSuggestionReview,
  EducationPlanStructuredContent,
} from '@teaching-plan-ai/contracts';
import { useEffect, useState } from 'react';

import {
  EducationPlanRequestError,
  finalizeEducationPlan,
  generateEducationPlanPedagogicalSuggestions,
  getEducationPlanPedagogicalReview,
  getEducationPlanStructuredContent,
  updateEducationPlanPedagogicalReview,
} from './education-plan-client';

interface EducationPlanPedagogicalSuggestionsProps {
  readonly plan: EducationPlanDetail;
  readonly hasUnsavedContent: boolean;
  readonly hasUnsavedAdministrativeMetadata: boolean;
  readonly onPlanFinalized: (plan: EducationPlanDetail) => void;
}

interface ReviewDraft {
  readonly integrationSuggestion: string;
  readonly learningActivity: string;
  readonly studentDigitalAction: string;
  readonly productEvidence: string;
  readonly assessmentSuggestion: string;
  readonly rationale: string;
}

type ReviewState =
  | { readonly status: 'loading' }
  | { readonly status: 'idle' }
  | { readonly status: 'ready'; readonly run: EducationPlanPedagogicalReviewRun }
  | { readonly status: 'error'; readonly message: string };

type StructuredContentState =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly content: EducationPlanStructuredContent | null }
  | { readonly status: 'error'; readonly message: string };

function createTargetSelections(run: EducationPlanPedagogicalReviewRun): Record<string, string> {
  const selections: Record<string, string> = {};

  for (const review of run.suggestions) {
    selections[review.id] = review.target === null ? '' : String(review.target.distributionIndex);
  }

  return selections;
}

function reviewTargetMatchesStructuredContent(
  review: EducationPlanPedagogicalSuggestionReview,
  content: EducationPlanStructuredContent,
): boolean {
  if (review.decision !== 'ACCEPTED' || review.target === null) {
    return review.decision !== 'ACCEPTED';
  }

  const item = content.distribution[review.target.distributionIndex];

  return item !== undefined && item.lessonName === review.target.lessonNameSnapshot;
}

function toDraft(review: EducationPlanPedagogicalSuggestionReview): ReviewDraft {
  return {
    integrationSuggestion: review.integrationSuggestion,
    learningActivity: review.learningActivity,
    studentDigitalAction: review.studentDigitalAction,
    productEvidence: review.productEvidence,
    assessmentSuggestion: review.assessmentSuggestion,
    rationale: review.rationale,
  };
}

function DecisionBadge({
  decision,
}: {
  readonly decision: EducationPlanPedagogicalSuggestionReview['decision'];
}) {
  const label =
    decision === 'ACCEPTED'
      ? 'Đã chấp nhận'
      : decision === 'REJECTED'
        ? 'Đã từ chối'
        : 'Chờ giáo viên quyết định';

  const className =
    decision === 'ACCEPTED'
      ? 'bg-emerald-100 text-emerald-800'
      : decision === 'REJECTED'
        ? 'bg-rose-100 text-rose-800'
        : 'bg-amber-100 text-amber-800';

  return (
    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${className}`}>{label}</span>
  );
}

function ReviewTextarea({
  label,
  value,
  disabled,
  onChange,
}: {
  readonly label: string;
  readonly value: string;
  readonly disabled: boolean;
  readonly onChange: (value: string) => void;
}) {
  return (
    <label className="block rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <span className="text-sm font-semibold text-slate-800">{label}</span>
      <textarea
        value={value}
        disabled={disabled}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        rows={6}
        className="mt-3 w-full resize-y rounded-xl border border-slate-200 bg-white p-3 text-sm leading-6 text-slate-700 outline-none focus:border-slate-400 disabled:cursor-not-allowed disabled:bg-slate-100"
      />
    </label>
  );
}

export function EducationPlanPedagogicalSuggestions({
  plan,
  hasUnsavedContent,
  hasUnsavedAdministrativeMetadata,
  onPlanFinalized,
}: EducationPlanPedagogicalSuggestionsProps) {
  const [state, setState] = useState<ReviewState>({ status: 'loading' });
  const [structuredContentState, setStructuredContentState] = useState<StructuredContentState>({
    status: 'loading',
  });
  const [targetSelections, setTargetSelections] = useState<Record<string, string>>({});
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [draft, setDraft] = useState<ReviewDraft | null>(null);
  const [showAllReviews, setShowAllReviews] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const run = await getEducationPlanPedagogicalReview(plan.id);

        if (!cancelled) {
          setState({ status: 'ready', run });
          setShowAllReviews(false);
          setTargetSelections((current) => {
            const next: Record<string, string> = {};

            for (const review of run.suggestions) {
              next[review.id] =
                review.target === null ? (current[review.id] ?? '') : String(review.target.distributionIndex);
            }

            return next;
          });
        }
      } catch (error: unknown) {
        if (cancelled) {
          return;
        }

        if (
          error instanceof EducationPlanRequestError &&
          error.code === 'EDUCATION_PLAN_PEDAGOGICAL_REVIEW_NOT_FOUND'
        ) {
          setState({ status: 'idle' });
          setTargetSelections({});
          setShowAllReviews(false);
          return;
        }

        setState({
          status: 'error',
          message:
            error instanceof Error ? error.message : 'Không thể tải phiên rà soát đề xuất sư phạm.',
        });
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [plan.id, plan.revision]);

  useEffect(() => {
    let cancelled = false;

    void getEducationPlanStructuredContent(plan.id)
      .then((snapshot) => {
        if (!cancelled) {
          setStructuredContentState({
            status: 'ready',
            content: snapshot.structuredContent,
          });
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setStructuredContentState({
            status: 'error',
            message:
              error instanceof Error
                ? error.message
                : 'Không thể tải cấu trúc Phụ lục III để chọn bài học.',
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [plan.id, plan.revision]);

  function getSelectedTarget(reviewId: string): EducationPlanPedagogicalReviewTarget | null {
    if (structuredContentState.status !== 'ready' || structuredContentState.content === null) {
      return null;
    }

    const rawIndex = targetSelections[reviewId] ?? '';

    if (!/^\d+$/.test(rawIndex)) {
      return null;
    }

    const distributionIndex = Number(rawIndex);

    if (!Number.isSafeInteger(distributionIndex) || distributionIndex < 0) {
      return null;
    }

    const item = structuredContentState.content.distribution[distributionIndex];

    if (item === undefined || item.lessonName.trim().length === 0) {
      return null;
    }

    return {
      kind: 'PL3_DISTRIBUTION',
      distributionIndex,
      lessonNameSnapshot: item.lessonName,
    };
  }

  const prerequisites: string[] = [];

  if ((plan.contentText?.trim().length ?? 0) === 0) {
    prerequisites.push('Cần lưu nội dung Kế hoạch giáo dục trước.');
  }

  if (plan.conditions === null) {
    prerequisites.push('Cần khai báo và lưu điều kiện thực tế của lớp/trường trước.');
  }

  if (hasUnsavedContent) {
    prerequisites.push('Nội dung đang có thay đổi chưa lưu.');
  }

  const hasPersistedAdministrativeMetadata =
    (plan.subjectGroupName?.trim().length ?? 0) > 0 &&
    (plan.signingPlace?.trim().length ?? 0) > 0 &&
    (plan.signingDate?.trim().length ?? 0) > 0;
  const administrativeMetadataFinalizationMessage = hasUnsavedAdministrativeMetadata
    ? 'Thông tin hành chính có thay đổi chưa lưu. Vui lòng lưu thông tin hành chính trước khi chốt kế hoạch.'
    : hasPersistedAdministrativeMetadata
      ? null
      : 'Cần khai báo và lưu Tổ chuyên môn, địa danh ký và ngày ký trước khi chốt kế hoạch.';

  const isFinalized = plan.status === 'FINALIZED';
  const run = state.status === 'ready' ? state.run : null;
  const isStale = !isFinalized && run !== null && run.planRevision !== plan.revision;
  const allReviewed =
    run !== null &&
    (run.status === 'INSUFFICIENT_BASIS' ||
      (run.suggestions.length > 0 &&
        run.suggestions.every((review) => review.decision !== 'PENDING')));

  const acceptedTargetsValid =
    run !== null &&
    (run.status === 'INSUFFICIENT_BASIS' ||
      run.suggestions.every((review) => {
        if (review.decision !== 'ACCEPTED') {
          return true;
        }

        return (
          structuredContentState.status === 'ready' &&
          structuredContentState.content !== null &&
          reviewTargetMatchesStructuredContent(review, structuredContentState.content)
        );
      }));

  const canGenerate = prerequisites.length === 0 && !isFinalized && busyAction === null;

  const finalizationRequirementsMet =
    !isFinalized &&
    !hasUnsavedContent &&
    administrativeMetadataFinalizationMessage === null &&
    run !== null &&
    !isStale &&
    allReviewed &&
    acceptedTargetsValid;

  const canFinalize = finalizationRequirementsMet && busyAction === null;

  const reviewSuggestions =
    run?.status === 'SUGGESTIONS_GENERATED' ? run.suggestions : [];
  const visibleReviews = showAllReviews ? reviewSuggestions : reviewSuggestions.slice(0, 3);
  const hiddenReviewCount = Math.max(0, reviewSuggestions.length - visibleReviews.length);

  async function refreshReview() {
    const latest = await getEducationPlanPedagogicalReview(plan.id);
    setState({ status: 'ready', run: latest });
    setTargetSelections(createTargetSelections(latest));
    return latest;
  }

  async function handleGenerate() {
    if (!canGenerate) {
      return;
    }

    setBusyAction('generate');

    try {
      await generateEducationPlanPedagogicalSuggestions(plan.id);
      await refreshReview();
      setEditingReviewId(null);
      setDraft(null);
      setShowAllReviews(false);
    } catch (error: unknown) {
      setState({
        status: 'error',
        message: error instanceof Error ? error.message : 'Không thể tạo đề xuất sư phạm bằng AI.',
      });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleDecision(
    review: EducationPlanPedagogicalSuggestionReview,
    action: 'ACCEPT' | 'REJECT',
  ) {
    if (isFinalized || isStale || busyAction !== null) {
      return;
    }

    setBusyAction(`${action}-${review.id}`);

    try {
      let latest: EducationPlanPedagogicalReviewRun;

      if (action === 'ACCEPT') {
        const target = getSelectedTarget(review.id);

        if (target === null) {
          return;
        }

        latest = await updateEducationPlanPedagogicalReview(plan.id, review.id, {
          action: 'ACCEPT',
          target,
        });
      } else {
        latest = await updateEducationPlanPedagogicalReview(plan.id, review.id, {
          action: 'REJECT',
        });
      }

      setState({ status: 'ready', run: latest });
      setTargetSelections(createTargetSelections(latest));
      setEditingReviewId(null);
      setDraft(null);
    } catch (error: unknown) {
      setState({
        status: 'error',
        message: error instanceof Error ? error.message : 'Không thể cập nhật quyết định rà soát.',
      });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleSaveEdit(review: EducationPlanPedagogicalSuggestionReview) {
    if (draft === null || isFinalized || isStale || busyAction !== null) {
      return;
    }

    setBusyAction(`EDIT-${review.id}`);

    try {
      const latest = await updateEducationPlanPedagogicalReview(plan.id, review.id, {
        action: 'EDIT',
        target: getSelectedTarget(review.id),
        ...draft,
      });

      setState({ status: 'ready', run: latest });
      setTargetSelections(createTargetSelections(latest));
      setEditingReviewId(null);
      setDraft(null);
    } catch (error: unknown) {
      setState({
        status: 'error',
        message:
          error instanceof Error ? error.message : 'Không thể lưu nội dung giáo viên chỉnh sửa.',
      });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleFinalize() {
    if (!canFinalize) {
      return;
    }

    setBusyAction('finalize');

    try {
      const finalizedPlan = await finalizeEducationPlan(plan.id);
      onPlanFinalized(finalizedPlan);
    } catch (error: unknown) {
      setState({
        status: 'error',
        message: error instanceof Error ? error.message : 'Không thể chốt Kế hoạch giáo dục.',
      });
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <section className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
            Trợ lý AI · Giáo viên quyết định
          </p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">
            Rà soát đề xuất sư phạm tích hợp năng lực số
          </h2>
          <p className="mt-2 max-w-4xl text-sm leading-6 text-slate-600">
            Mã năng lực số do deterministic retrieval xác định. AI tạo bản nháp sư phạm; giáo viên
            có quyền chỉnh sửa, chấp nhận hoặc từ chối trước khi chốt kế hoạch.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!canGenerate}
            onClick={() => {
              void handleGenerate();
            }}
            className="rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {busyAction === 'generate' ? 'AI đang phân tích...' : 'Tạo đề xuất bằng AI'}
          </button>

          <button
            type="button"
            disabled={!canFinalize}
            onClick={() => {
              void handleFinalize();
            }}
            className="rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {busyAction === 'finalize' ? 'Đang chốt...' : 'Chốt Kế hoạch giáo dục'}
          </button>

          {isFinalized ? (
            <a
              href={`/api/education-plans/${encodeURIComponent(plan.id)}/exports/pl3.docx`}
              className="rounded-xl bg-blue-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-600"
            >
              Xuất Word
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="rounded-xl bg-slate-300 px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed"
            >
              Xuất Word
            </button>
          )}
        </div>
      </div>

      {isFinalized ? (
        <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          Kế hoạch đã được chốt và chuyển sang chế độ chỉ đọc.
        </div>
      ) : null}

      {prerequisites.length > 0 ? (
        <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-semibold text-amber-900">Chưa thể tạo đề xuất mới</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-800">
            {prerequisites.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {!isFinalized && administrativeMetadataFinalizationMessage !== null ? (
        <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-semibold text-amber-900">Chưa thể chốt kế hoạch</p>
          <p className="mt-2 text-sm text-amber-800">
            {administrativeMetadataFinalizationMessage}
          </p>
        </div>
      ) : null}

      {isStale ? (
        <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Nội dung hoặc điều kiện của kế hoạch đã thay đổi sau phiên AI gần nhất. Hãy tạo lại đề
          xuất trước khi tiếp tục rà soát hoặc chốt.
        </div>
      ) : null}

      {state.status === 'loading' ? (
        <p className="mt-5 text-sm text-slate-500">Đang tải phiên rà soát gần nhất...</p>
      ) : null}

      {state.status === 'error' ? (
        <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {state.message}
        </div>
      ) : null}

      {run?.status === 'SUGGESTIONS_GENERATED' && structuredContentState.status === 'loading' ? (
        <div className="mt-4 rounded-2xl border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-800">
          Đang tải danh sách bài học từ Phụ lục III...
        </div>
      ) : null}

      {run?.status === 'SUGGESTIONS_GENERATED' && structuredContentState.status === 'error' ? (
        <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {structuredContentState.message}
        </div>
      ) : null}

      {run?.status === 'SUGGESTIONS_GENERATED' &&
      structuredContentState.status === 'ready' &&
      (structuredContentState.content === null ||
        structuredContentState.content.distribution.length === 0) ? (
        <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Chưa có bài học đã lưu trong Phụ lục III. Hãy hoàn thiện và lưu phần Phân phối chương
          trình trước khi chấp nhận đề xuất.
        </div>
      ) : null}

      {state.status === 'idle' ? (
        <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
          Chưa có phiên đề xuất sư phạm được lưu. Hãy tạo đề xuất bằng AI để bắt đầu rà soát.
        </div>
      ) : null}

      {run?.status === 'INSUFFICIENT_BASIS' ? (
        <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="font-semibold text-slate-900">
            Chưa đủ căn cứ để đề xuất tích hợp năng lực số
          </p>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Deterministic retrieval không xác định được căn cứ phù hợp nên AI không được gọi. Phiên
            kết quả này đã được lưu và có thể dùng để chốt kế hoạch.
          </p>
        </div>
      ) : null}

      {run?.status === 'SUGGESTIONS_GENERATED' ? (
        <div className="mt-6 space-y-4">
          {visibleReviews.map((review) => {
            const editing = editingReviewId === review.id;
            const activeDraft = editing && draft !== null ? draft : toDraft(review);
            const reviewBusy = busyAction !== null && busyAction.endsWith(review.id);
            const selectedTarget = getSelectedTarget(review.id);
            const selectedTargetIndex = targetSelections[review.id] ?? '';
            const persistedTargetIndex =
              review.target === null ? '' : String(review.target.distributionIndex);
            const targetLabel =
              review.decision === 'ACCEPTED'
                ? 'Giáo viên đã xác nhận'
                : review.revision === 1 &&
                    review.target !== null &&
                    selectedTargetIndex === persistedTargetIndex
                  ? 'Hệ thống gợi ý'
                  : selectedTarget === null
                    ? 'Chưa chọn bài học'
                    : 'Giáo viên đang chọn';

            return (
              <article key={review.id} className="rounded-3xl border border-slate-200 p-5">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-slate-950 px-3 py-1 text-xs font-semibold text-white">
                        {review.candidate.componentCode}
                      </span>
                      <h3 className="font-semibold text-slate-950">
                        {review.candidate.componentName}
                      </h3>
                      <DecisionBadge decision={review.decision} />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {!editing ? (
                      <button
                        type="button"
                        disabled={isFinalized || isStale || busyAction !== null}
                        onClick={() => {
                          setEditingReviewId(review.id);
                          setDraft(toDraft(review));
                        }}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Chỉnh sửa
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={reviewBusy}
                          onClick={() => {
                            void handleSaveEdit(review);
                          }}
                          className="rounded-lg bg-slate-950 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                        >
                          Lưu chỉnh sửa
                        </button>
                        <button
                          type="button"
                          disabled={reviewBusy}
                          onClick={() => {
                            setEditingReviewId(null);
                            setDraft(null);
                          }}
                          className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50"
                        >
                          Hủy
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      disabled={
                        isFinalized ||
                        isStale ||
                        busyAction !== null ||
                        editing ||
                        selectedTarget === null
                      }
                      onClick={() => {
                        void handleDecision(review, 'ACCEPT');
                      }}
                      className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Chấp nhận
                    </button>

                    <button
                      type="button"
                      disabled={isFinalized || isStale || busyAction !== null || editing}
                      onClick={() => {
                        void handleDecision(review, 'REJECT');
                      }}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Từ chối
                    </button>
                  </div>
                </div>

                <div className="mt-4 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      Áp dụng cho bài học
                    </span>
                    <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-indigo-700">
                      {targetLabel}
                    </span>
                  </div>
                  <select
                    value={selectedTargetIndex}
                    disabled={
                      isFinalized ||
                      isStale ||
                      busyAction !== null ||
                      editing ||
                      structuredContentState.status !== 'ready' ||
                      structuredContentState.content === null
                    }
                    onChange={(event) => {
                      setTargetSelections((current) => ({
                        ...current,
                        [review.id]: event.target.value,
                      }));
                    }}
                    className="mt-2 w-full rounded-xl border border-indigo-200 bg-white px-3 py-3 text-sm text-slate-800 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-slate-100"
                  >
                    <option value="">-- Chọn bài học trong Phụ lục III --</option>
                    {structuredContentState.status === 'ready' &&
                    structuredContentState.content !== null
                      ? structuredContentState.content.distribution.map((item, index) => (
                          <option key={`review-target-${index}`} value={String(index)}>
                            {index + 1}. {item.lessonName}
                          </option>
                        ))
                      : null}
                  </select>
                  <p className="mt-2 text-xs leading-5 text-slate-600">
                    Hệ thống điền trước khi có đủ căn cứ. Giáo viên có thể giữ nguyên, thay đổi hoặc từ chối.
                  </p>
                </div>

                {editing ? (
                  <div className="mt-5 grid gap-3 lg:grid-cols-2">
                    <ReviewTextarea
                      label="1. Cách tích hợp đề xuất"
                      value={activeDraft.integrationSuggestion}
                      disabled={false}
                      onChange={(value) => {
                        if (draft !== null) {
                          setDraft({ ...draft, integrationSuggestion: value });
                        }
                      }}
                    />
                    <ReviewTextarea
                      label="2. Hoạt động học tập"
                      value={activeDraft.learningActivity}
                      disabled={false}
                      onChange={(value) => {
                        if (draft !== null) {
                          setDraft({ ...draft, learningActivity: value });
                        }
                      }}
                    />
                    <ReviewTextarea
                      label="3. Hành động số trực tiếp của học sinh"
                      value={activeDraft.studentDigitalAction}
                      disabled={false}
                      onChange={(value) => {
                        if (draft !== null) {
                          setDraft({ ...draft, studentDigitalAction: value });
                        }
                      }}
                    />
                    <ReviewTextarea
                      label="4. Sản phẩm / minh chứng"
                      value={activeDraft.productEvidence}
                      disabled={false}
                      onChange={(value) => {
                        if (draft !== null) {
                          setDraft({ ...draft, productEvidence: value });
                        }
                      }}
                    />
                    <ReviewTextarea
                      label="5. Gợi ý đánh giá"
                      value={activeDraft.assessmentSuggestion}
                      disabled={false}
                      onChange={(value) => {
                        if (draft !== null) {
                          setDraft({ ...draft, assessmentSuggestion: value });
                        }
                      }}
                    />
                    <ReviewTextarea
                      label="6. Lý do đề xuất"
                      value={activeDraft.rationale}
                      disabled={false}
                      onChange={(value) => {
                        if (draft !== null) {
                          setDraft({ ...draft, rationale: value });
                        }
                      }}
                    />
                  </div>
                ) : (
                  <>
                    <div className="mt-4 space-y-2 text-sm leading-6 text-slate-700">
                      <p>
                        <strong>Hoạt động:</strong> {review.learningActivity}
                      </p>
                      <p>
                        <strong>Minh chứng:</strong> {review.productEvidence}
                      </p>
                    </div>

                    <details className="mt-3 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                      <summary className="cursor-pointer font-semibold text-slate-800">
                        Xem chi tiết
                      </summary>
                      <div className="mt-3 space-y-2 leading-6">
                        <p><strong>Cách tích hợp:</strong> {review.integrationSuggestion}</p>
                        <p><strong>Hành động số:</strong> {review.studentDigitalAction}</p>
                        <p><strong>Đánh giá:</strong> {review.assessmentSuggestion}</p>
                        <p><strong>Cơ sở đề xuất:</strong> {review.rationale}</p>
                      </div>
                    </details>
                  </>
                )}
              </article>
            );
          })}

          {hiddenReviewCount > 0 ? (
            <button
              type="button"
              onClick={() => {
                setShowAllReviews(true);
              }}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
            >
              Xem thêm {hiddenReviewCount} đề xuất
            </button>
          ) : null}

          {showAllReviews && reviewSuggestions.length > 3 ? (
            <button
              type="button"
              onClick={() => {
                setShowAllReviews(false);
              }}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
            >
              Thu gọn
            </button>
          ) : null}
        </div>
      ) : null}

      {run !== null && !isFinalized ? (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
          {allReviewed
            ? acceptedTargetsValid
              ? finalizationRequirementsMet
                ? 'Tất cả đề xuất đã được giáo viên quyết định và các đề xuất được chấp nhận đã có bài học đích hợp lệ. Có thể chốt Kế hoạch giáo dục.'
                : 'Tất cả đề xuất đã được giáo viên quyết định và các đề xuất được chấp nhận đã có bài học đích hợp lệ. Hãy hoàn tất các điều kiện còn thiếu ở phía trên trước khi chốt kế hoạch.'
              : 'Có đề xuất đã chấp nhận nhưng chưa có bài học đích hợp lệ. Hãy chọn lại bài học và chấp nhận trước khi chốt.'
            : 'Cần chấp nhận hoặc từ chối tất cả đề xuất trước khi chốt Kế hoạch giáo dục.'}
        </div>
      ) : null}
    </section>
  );
}
