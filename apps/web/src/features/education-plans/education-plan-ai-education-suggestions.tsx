'use client';

import type {
  EducationPlanAiEducationOpportunity,
  EducationPlanAiEducationOpportunityResult,
  EducationPlanAiEducationReviewRun,
  EducationPlanAiEducationSuggestionReview,
  EducationPlanDetail,
} from '@teaching-plan-ai/contracts';
import { useEffect, useMemo, useState } from 'react';

import {
  EducationPlanRequestError,
  generateEducationPlanAiEducationSuggestions,
  getEducationPlanAiEducationOpportunities,
  getEducationPlanAiEducationReview,
  updateEducationPlanAiEducationReview,
} from './education-plan-client';

interface Props {
  readonly plan: EducationPlanDetail;
  readonly hasUnsavedContent: boolean;
}

type OpportunityState =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly result: EducationPlanAiEducationOpportunityResult }
  | { readonly status: 'error'; readonly message: string };

type ReviewState =
  | { readonly status: 'loading' }
  | { readonly status: 'none' }
  | { readonly status: 'ready'; readonly run: EducationPlanAiEducationReviewRun }
  | { readonly status: 'error'; readonly message: string };

interface EditDraft {
  readonly integrationSuggestion: string;
  readonly learningActivity: string;
  readonly productEvidence: string;
}

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function decisionLabel(decision: EducationPlanAiEducationSuggestionReview['decision']): string {
  if (decision === 'ACCEPTED') return 'Đã chấp nhận';
  if (decision === 'REJECTED') return 'Đã bỏ qua';
  return 'Cần xem xét';
}

function decisionClassName(decision: EducationPlanAiEducationSuggestionReview['decision']): string {
  if (decision === 'ACCEPTED') return 'bg-emerald-100 text-emerald-800';
  if (decision === 'REJECTED') return 'bg-slate-200 text-slate-700';
  return 'bg-amber-100 text-amber-800';
}

function opportunitySelectionKey(opportunity: EducationPlanAiEducationOpportunity): string {
  return `${opportunity.mappingRuleId}:${opportunity.target.kind}:${opportunity.target.distributionIndex}`;
}

function selectBestOpportunityPerLesson(
  opportunities: readonly EducationPlanAiEducationOpportunity[],
): readonly EducationPlanAiEducationOpportunity[] {
  const seen = new Set<number>();
  const selected: EducationPlanAiEducationOpportunity[] = [];

  for (const opportunity of opportunities) {
    const index = opportunity.target.distributionIndex;
    if (seen.has(index)) continue;
    seen.add(index);
    selected.push(opportunity);
  }

  return selected;
}

export function EducationPlanAiEducationSuggestions({ plan, hasUnsavedContent }: Props) {
  const [opportunityState, setOpportunityState] = useState<OpportunityState>({ status: 'loading' });
  const [reviewState, setReviewState] = useState<ReviewState>({ status: 'loading' });
  const [confirmedOpportunities, setConfirmedOpportunities] = useState<Record<string, boolean>>({});
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<EditDraft | null>(null);

  useEffect(() => {
    let cancelled = false;

    void getEducationPlanAiEducationOpportunities(plan.id)
      .then((result) => {
        if (!cancelled) {
          setOpportunityState({ status: 'ready', result });
          setConfirmedOpportunities({});
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setOpportunityState({
            status: 'error',
            message: getErrorMessage(error, 'Không thể tải cơ hội tích hợp giáo dục AI.'),
          });
        }
      });

    void getEducationPlanAiEducationReview(plan.id)
      .then((run) => {
        if (!cancelled) setReviewState({ status: 'ready', run });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (
          error instanceof EducationPlanRequestError &&
          error.code === 'EDUCATION_PLAN_AI_EDUCATION_REVIEW_NOT_FOUND'
        ) {
          setReviewState({ status: 'none' });
          return;
        }
        setReviewState({
          status: 'error',
          message: getErrorMessage(error, 'Không thể tải gợi ý giáo dục AI đã tạo.'),
        });
      });

    return () => {
      cancelled = true;
    };
  }, [plan.id, plan.revision]);

  const visibleOpportunities = useMemo(() => {
    if (opportunityState.status !== 'ready' || opportunityState.result.status !== 'CANDIDATES_FOUND') {
      return [];
    }
    return selectBestOpportunityPerLesson(opportunityState.result.opportunities);
  }, [opportunityState]);

  const expectedReviewRevision = plan.status === 'FINALIZED' ? plan.revision - 1 : plan.revision;
  const currentReview =
    reviewState.status === 'ready' && reviewState.run.planRevision === expectedReviewRevision
      ? reviewState.run
      : null;
  const staleReview =
    reviewState.status === 'ready' && reviewState.run.planRevision !== expectedReviewRevision;

  async function handleGenerate() {
    const confirmed = visibleOpportunities.filter(
      (item) => confirmedOpportunities[opportunitySelectionKey(item)] === true,
    );
    if (confirmed.length === 0 || hasUnsavedContent || plan.status !== 'DRAFT') return;

    setBusyAction('generate');
    try {
      const run = await generateEducationPlanAiEducationSuggestions(plan.id, {
        confirmedOpportunities: confirmed.map((item) => ({
          mappingRuleId: item.mappingRuleId,
          target: item.target,
        })),
      });
      setReviewState({ status: 'ready', run });
      setConfirmedOpportunities({});
    } catch (error: unknown) {
      setReviewState({
        status: 'error',
        message: getErrorMessage(error, 'Không thể tạo gợi ý giáo dục AI.'),
      });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleDecision(
    review: EducationPlanAiEducationSuggestionReview,
    action: 'ACCEPT' | 'REJECT',
  ) {
    setBusyAction(`${action}:${review.id}`);
    try {
      const run = await updateEducationPlanAiEducationReview(plan.id, review.id, { action });
      setReviewState({ status: 'ready', run });
      setEditingReviewId(null);
      setEditDraft(null);
    } catch (error: unknown) {
      setReviewState({
        status: 'error',
        message: getErrorMessage(error, 'Không thể cập nhật quyết định giáo dục AI.'),
      });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleSaveEdit(review: EducationPlanAiEducationSuggestionReview) {
    if (editDraft === null) return;

    setBusyAction(`EDIT:${review.id}`);
    try {
      const run = await updateEducationPlanAiEducationReview(plan.id, review.id, {
        action: 'EDIT',
        integrationSuggestion: editDraft.integrationSuggestion,
        learningActivity: editDraft.learningActivity,
        studentAction: review.studentAction,
        productEvidence: editDraft.productEvidence,
        assessmentSuggestion: review.assessmentSuggestion,
        rationale: review.rationale,
        safetyEthicsNote: review.safetyEthicsNote,
      });
      setReviewState({ status: 'ready', run });
      setEditingReviewId(null);
      setEditDraft(null);
    } catch (error: unknown) {
      setReviewState({
        status: 'error',
        message: getErrorMessage(error, 'Không thể lưu nội dung chỉnh sửa.'),
      });
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <section className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-col gap-2">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-cyan-700">
          Tích hợp giáo dục AI — tùy chọn
        </p>
        <h2 className="text-xl font-black text-slate-950">Cơ hội phù hợp trong bài học</h2>
        <p className="max-w-4xl text-sm leading-6 text-slate-600">
          Hệ thống chỉ gợi ý khi có địa chỉ phù hợp. Giáo viên quyết định chấp nhận, chỉnh sửa hoặc bỏ qua;
          phần này không làm thay đổi yêu cầu cần đạt của môn học và không cản việc chốt kế hoạch.
        </p>
      </div>

      {hasUnsavedContent ? (
        <p className="mt-4 rounded-2xl bg-amber-50 p-4 text-sm font-medium text-amber-800">
          Hãy lưu nội dung Kế hoạch giáo dục trước khi rà soát cơ hội tích hợp AI.
        </p>
      ) : null}

      {staleReview ? (
        <p className="mt-4 rounded-2xl bg-amber-50 p-4 text-sm text-amber-800">
          Kế hoạch đã thay đổi sau lần rà soát AI trước. Hãy xác nhận lại các cơ hội phù hợp nếu muốn sử dụng.
        </p>
      ) : null}

      {currentReview !== null ? (
        <div className="mt-5 space-y-4">
          {currentReview.suggestions.map((review) => (
            <article key={review.id} className="rounded-2xl border border-slate-200 p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-bold text-slate-950">
                    {review.candidate.requirementCode} — {review.candidate.componentName}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {review.target === null ? 'Đã bỏ qua' : review.target.lessonNameSnapshot}
                  </p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${decisionClassName(review.decision)}`}>
                  {decisionLabel(review.decision)}
                </span>
              </div>

              {editingReviewId === review.id && editDraft !== null ? (
                <div className="mt-4 space-y-3">
                  <label className="block text-sm font-semibold text-slate-700">
                    Nội dung tích hợp
                    <textarea
                      rows={3}
                      value={editDraft.integrationSuggestion}
                      onChange={(event) => setEditDraft({ ...editDraft, integrationSuggestion: event.target.value })}
                      className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-sm font-normal leading-6"
                    />
                  </label>
                  <label className="block text-sm font-semibold text-slate-700">
                    Hoạt động
                    <textarea
                      rows={3}
                      value={editDraft.learningActivity}
                      onChange={(event) => setEditDraft({ ...editDraft, learningActivity: event.target.value })}
                      className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-sm font-normal leading-6"
                    />
                  </label>
                  <label className="block text-sm font-semibold text-slate-700">
                    Minh chứng
                    <textarea
                      rows={2}
                      value={editDraft.productEvidence}
                      onChange={(event) => setEditDraft({ ...editDraft, productEvidence: event.target.value })}
                      className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-sm font-normal leading-6"
                    />
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => void handleSaveEdit(review)}
                      className="rounded-xl bg-slate-950 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                    >
                      Lưu chỉnh sửa
                    </button>
                    <button
                      type="button"
                      onClick={() => { setEditingReviewId(null); setEditDraft(null); }}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
                    >
                      Hủy
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="mt-4 text-sm leading-6 text-slate-700">
                    <strong>Hoạt động:</strong> {review.learningActivity}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-slate-700">
                    <strong>Minh chứng:</strong> {review.productEvidence}
                  </p>
                  <details className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
                    <summary className="cursor-pointer font-semibold text-slate-700">Xem chi tiết</summary>
                    <div className="mt-3 space-y-2 leading-6">
                      <p><strong>YCCD:</strong> {review.candidate.requirementText}</p>
                      <p><strong>Nội dung tích hợp:</strong> {review.integrationSuggestion}</p>
                      <p><strong>Đánh giá:</strong> {review.assessmentSuggestion}</p>
                      <p><strong>An toàn/đạo đức:</strong> {review.safetyEthicsNote}</p>
                      <p><strong>Nguồn:</strong> {review.candidate.sourceReference}</p>
                    </div>
                  </details>

                  {plan.status === 'DRAFT' && review.decision !== 'REJECTED' ? (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {review.decision === 'PENDING' ? (
                        <button
                          type="button"
                          disabled={busyAction !== null}
                          onClick={() => void handleDecision(review, 'ACCEPT')}
                          className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                        >
                          Chấp nhận
                        </button>
                      ) : null}
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() => {
                          setEditingReviewId(review.id);
                          setEditDraft({
                            integrationSuggestion: review.integrationSuggestion,
                            learningActivity: review.learningActivity,
                            productEvidence: review.productEvidence,
                          });
                        }}
                        className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50"
                      >
                        Chỉnh sửa
                      </button>
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() => void handleDecision(review, 'REJECT')}
                        className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50"
                      >
                        Bỏ qua
                      </button>
                    </div>
                  ) : null}
                </>
              )}
            </article>
          ))}
        </div>
      ) : null}

      {currentReview === null && opportunityState.status === 'loading' ? (
        <p className="mt-5 text-sm text-slate-500">Đang rà soát các cơ hội phù hợp...</p>
      ) : null}

      {currentReview === null && opportunityState.status === 'error' ? (
        <p role="alert" className="mt-5 rounded-2xl bg-rose-50 p-4 text-sm text-rose-700">
          {opportunityState.message}
        </p>
      ) : null}

      {currentReview === null && opportunityState.status === 'ready' && opportunityState.result.status === 'NO_RELEVANT_OPPORTUNITY' ? (
        <p className="mt-5 rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">
          Không có đề xuất tích hợp nổi bật.
        </p>
      ) : null}

      {currentReview === null && opportunityState.status === 'ready' && opportunityState.result.status === 'INSUFFICIENT_BASIS' ? (
        <p className="mt-5 rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">
          Chưa đủ căn cứ để đề xuất.
        </p>
      ) : null}

      {currentReview === null && visibleOpportunities.length > 0 ? (
        <div className="mt-5 space-y-3">
          {visibleOpportunities.map((opportunity) => (
            <label
              key={opportunitySelectionKey(opportunity)}
              className="block cursor-pointer rounded-2xl border border-slate-200 p-4 hover:border-cyan-300"
            >
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={confirmedOpportunities[opportunitySelectionKey(opportunity)] === true}
                  disabled={plan.status !== 'DRAFT' || hasUnsavedContent}
                  onChange={(event) => setConfirmedOpportunities((current) => ({
                    ...current,
                    [opportunitySelectionKey(opportunity)]: event.target.checked,
                  }))}
                  className="mt-1 h-4 w-4"
                />
                <div className="min-w-0">
                  <p className="font-bold text-slate-950">{opportunity.target.lessonNameSnapshot}</p>
                  <p className="mt-1 text-sm font-semibold text-cyan-800">
                    {opportunity.aiRequirement.requirementCode} — {opportunity.aiRequirement.componentName}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-slate-700">
                    <strong>Hoạt động:</strong> {opportunity.activityPattern}
                  </p>
                  <p className="mt-1 text-sm leading-6 text-slate-700">
                    <strong>Minh chứng:</strong> {opportunity.evidencePattern}
                  </p>
                  <p className="mt-3 text-sm font-semibold text-slate-800">
                    Bài này có hoạt động/sản phẩm sử dụng hoặc đánh giá AI.
                  </p>
                </div>
              </div>
            </label>
          ))}

          {plan.status === 'DRAFT' ? (
            <button
              type="button"
              disabled={
                busyAction !== null ||
                hasUnsavedContent ||
                !visibleOpportunities.some(
                  (item) => confirmedOpportunities[opportunitySelectionKey(item)] === true,
                )
              }
              onClick={() => void handleGenerate()}
              className="rounded-xl bg-cyan-800 px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busyAction === 'generate' ? 'Đang tạo gợi ý...' : 'Tạo gợi ý đã xác nhận'}
            </button>
          ) : null}
        </div>
      ) : null}

      {reviewState.status === 'error' ? (
        <p role="alert" className="mt-4 rounded-2xl bg-rose-50 p-4 text-sm text-rose-700">
          {reviewState.message}
        </p>
      ) : null}
    </section>
  );
}
