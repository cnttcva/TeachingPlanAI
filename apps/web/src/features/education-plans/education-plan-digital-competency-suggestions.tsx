'use client';

import type {
  EducationPlanDetail,
  EducationPlanDigitalCompetencySuggestionResult,
} from '@teaching-plan-ai/contracts';

import { useRouter } from 'next/navigation';

import { useState } from 'react';

import {
  EducationPlanRequestError,
  getEducationPlanDigitalCompetencyCandidates,
} from './education-plan-client';

interface EducationPlanDigitalCompetencySuggestionsProps {
  readonly plan: EducationPlanDetail;
  readonly hasUnsavedContent: boolean;
}

type SuggestionState =
  | {
      readonly status: 'idle';
    }
  | {
      readonly status: 'loading';
    }
  | {
      readonly status: 'ready';
      readonly planRevision: number;
      readonly result: EducationPlanDigitalCompetencySuggestionResult;
    }
  | {
      readonly status: 'error';
      readonly message: string;
    };

function getSuggestionErrorMessage(error: unknown): string {
  if (!(error instanceof EducationPlanRequestError)) {
    return 'Không thể lấy gợi ý năng lực số. Vui lòng thử lại.';
  }

  if (error.code === 'EDUCATION_PLAN_DIGITAL_COMPETENCY_INPUT_INCOMPLETE') {
    return 'Kế hoạch phải có nội dung đã lưu và điều kiện thực tế trước khi gợi ý năng lực số.';
  }

  if (error.code === 'EDUCATION_PLAN_DIGITAL_COMPETENCY_GRADE_UNSUPPORTED') {
    return 'Gợi ý năng lực số THCS hiện chỉ hỗ trợ khối 6, 7, 8 và 9.';
  }

  if (error.status === 404) {
    return 'Không tìm thấy Kế hoạch giáo dục hoặc Thầy/Cô không có quyền truy cập kế hoạch này.';
  }

  if (error.status >= 500) {
    return 'Dịch vụ gợi ý năng lực số đang tạm thời không khả dụng.';
  }

  return error.message || 'Không thể lấy gợi ý năng lực số. Vui lòng thử lại.';
}

function TextList({
  values,
  emptyText = 'Không có',
}: {
  readonly values: readonly string[];
  readonly emptyText?: string;
}) {
  if (values.length === 0) {
    return <span className="text-slate-400">{emptyText}</span>;
  }

  return (
    <ul className="mt-1 list-disc space-y-1 pl-5">
      {values.map((value, index) => (
        <li key={`${index}-${value}`}>{value}</li>
      ))}
    </ul>
  );
}

export function EducationPlanDigitalCompetencySuggestions({
  plan,
  hasUnsavedContent,
}: EducationPlanDigitalCompetencySuggestionsProps) {
  const router = useRouter();

  const [suggestionState, setSuggestionState] = useState<SuggestionState>({
    status: 'idle',
  });

  const prerequisites: string[] = [];

  if ((plan.contentText?.trim().length ?? 0) === 0) {
    prerequisites.push('Lưu nội dung Kế hoạch giáo dục trước.');
  }

  if (plan.conditions === null) {
    prerequisites.push('Khai báo và lưu điều kiện thực tế của lớp/trường trước.');
  }

  if (hasUnsavedContent) {
    prerequisites.push('Nội dung đang có thay đổi chưa lưu. Hãy lưu nội dung trước khi phân tích.');
  }

  if (plan.gradeLevel < 6 || plan.gradeLevel > 9) {
    prerequisites.push('Gợi ý năng lực số THCS hiện chỉ áp dụng cho khối 6–9.');
  }

  const canRequest = prerequisites.length === 0 && suggestionState.status !== 'loading';

  const currentResult =
    suggestionState.status === 'ready' &&
    suggestionState.planRevision === plan.revision &&
    !hasUnsavedContent
      ? suggestionState.result
      : null;

  async function handleRequestSuggestions() {
    if (!canRequest) {
      return;
    }

    setSuggestionState({
      status: 'loading',
    });

    try {
      const result = await getEducationPlanDigitalCompetencyCandidates(plan.id);

      setSuggestionState({
        status: 'ready',
        planRevision: plan.revision,
        result,
      });
    } catch (error: unknown) {
      if (error instanceof EducationPlanRequestError && error.status === 401) {
        router.replace('/login');
        return;
      }

      setSuggestionState({
        status: 'error',
        message: getSuggestionErrorMessage(error),
      });
    }
  }

  return (
    <section className="rounded-[28px] border border-cyan-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
        <div className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-cyan-700">Năng lực số</p>

          <h2 className="mt-2 text-xl font-black text-slate-950">Gợi ý tích hợp năng lực số</h2>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Hệ thống chỉ truy xuất các mã năng lực số hợp lệ từ bộ dữ liệu chuẩn THCS dựa trên nội
            dung và điều kiện thực tế đã lưu của kế hoạch. Trình duyệt không gửi mã lớp, môn học,
            nội dung hay điều kiện để tự lựa chọn lại ở bước này.
          </p>
        </div>

        <button
          type="button"
          disabled={!canRequest}
          onClick={() => {
            void handleRequestSuggestions();
          }}
          className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-2xl bg-cyan-700 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-cyan-700/20 transition hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {suggestionState.status === 'loading'
            ? 'Đang phân tích...'
            : 'Gợi ý tích hợp năng lực số'}
        </button>
      </div>

      {plan.status === 'FINALIZED' && (
        <p className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800">
          Kế hoạch đã chốt. Chức năng này chỉ đọc và hiển thị kết quả tham khảo, không thay đổi nội
          dung kế hoạch.
        </p>
      )}

      {prerequisites.length > 0 && (
        <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4">
          <p className="text-sm font-bold text-amber-900">Cần hoàn thành trước khi gợi ý:</p>

          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-amber-800">
            {prerequisites.map((prerequisite) => (
              <li key={prerequisite}>{prerequisite}</li>
            ))}
          </ul>
        </div>
      )}

      {suggestionState.status === 'loading' && (
        <p role="status" className="mt-5 text-sm font-semibold text-cyan-700">
          Đang đối chiếu nội dung kế hoạch với bộ năng lực số chuẩn THCS...
        </p>
      )}

      {suggestionState.status === 'error' && (
        <p
          role="alert"
          className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
        >
          {suggestionState.message}
        </p>
      )}

      {currentResult !== null && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full border border-cyan-200 bg-cyan-50 px-3 py-1.5 text-xs font-bold text-cyan-800">
              Khung v{currentResult.frameworkVersion}
            </span>

            <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700">
              Khối {currentResult.gradeBand}
            </span>

            <span className="rounded-full border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-bold text-violet-800">
              {currentResult.proficiencyLevel}
            </span>
          </div>

          {currentResult.status === 'INSUFFICIENT_BASIS' && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-5">
              <p className="font-bold text-slate-900">Chưa đủ căn cứ để gán mã năng lực số.</p>

              <p className="mt-2 text-sm leading-6 text-slate-600">
                Hệ thống không tìm thấy bằng chứng từ khóa đủ rõ để lựa chọn thành phần năng lực số.
                Theo nguyên tắc fail-closed, không có mã nào được tự tạo hoặc gán suy đoán.
              </p>
            </div>
          )}

          {currentResult.status === 'CANDIDATES_FOUND' && (
            <div className="space-y-4">
              {currentResult.candidates.map((candidate) => (
                <article
                  key={`${candidate.domainCode}-${candidate.componentCode}`}
                  className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5"
                >
                  <div className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.12em] text-cyan-700">
                        Lĩnh vực {candidate.domainCode} · {candidate.domainName}
                      </p>

                      <h3 className="mt-2 text-lg font-black text-slate-950">
                        {candidate.componentCode} · {candidate.componentName}
                      </h3>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-bold text-blue-800">
                        Điểm {candidate.score}
                      </span>

                      <span
                        className={[
                          'rounded-full border px-3 py-1 text-xs font-bold',
                          candidate.subjectPriorityMatched
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-slate-200 bg-white text-slate-600',
                        ].join(' ')}
                      >
                        {candidate.subjectPriorityMatched
                          ? 'Phù hợp ưu tiên môn học'
                          : 'Không có ưu tiên môn học'}
                      </span>
                    </div>
                  </div>

                  <dl className="mt-5 grid gap-4 text-sm leading-6 lg:grid-cols-2">
                    <div>
                      <dt className="font-bold text-slate-800">Bằng chứng từ khóa khớp</dt>
                      <dd className="text-slate-600">
                        <TextList values={candidate.matchedKeywords} />
                      </dd>
                    </div>

                    <div>
                      <dt className="font-bold text-slate-800">Điều kiện đã khớp</dt>
                      <dd className="text-slate-600">
                        <TextList
                          values={candidate.matchedRequiredConditions}
                          emptyText="Không có điều kiện bổ sung được ghi nhận là đã khớp."
                        />
                      </dd>
                    </div>

                    <div>
                      <dt className="font-bold text-slate-800">Điều kiện mapping yêu cầu</dt>
                      <dd className="text-slate-600">
                        <TextList values={candidate.requiredConditions} />
                      </dd>
                    </div>

                    <div>
                      <dt className="font-bold text-slate-800">Trường hợp loại trừ</dt>
                      <dd className="text-slate-600">
                        <TextList
                          values={candidate.exclusionCases}
                          emptyText="Không có trường hợp loại trừ được khai báo."
                        />
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-5 rounded-2xl border border-white bg-white p-4">
                    <p className="text-sm font-bold text-slate-900">
                      Chỉ báo {currentResult.proficiencyLevel}
                    </p>

                    <div className="mt-3 space-y-3">
                      {candidate.indicators.map((indicator) => (
                        <div
                          key={indicator.code}
                          className="rounded-xl border border-violet-100 bg-violet-50/50 p-3"
                        >
                          <p className="text-sm font-black text-violet-900">{indicator.code}</p>

                          <p className="mt-1 text-sm leading-6 text-slate-700">
                            {indicator.description}
                          </p>

                          <p className="mt-2 text-xs font-semibold text-slate-500">
                            {indicator.proficiencyLevel} · Khối {indicator.gradeBand}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 grid gap-4 lg:grid-cols-2">
                    <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4">
                      <p className="text-sm font-bold text-emerald-900">
                        Sản phẩm / minh chứng gợi ý
                      </p>

                      <div className="mt-2 text-sm leading-6 text-emerald-900">
                        <TextList values={candidate.suggestedEvidence} />
                      </div>
                    </div>

                    <div className="rounded-2xl border border-blue-100 bg-blue-50/50 p-4">
                      <p className="text-sm font-bold text-blue-900">Ví dụ đại diện</p>

                      <p className="mt-2 text-sm leading-6 text-blue-900">
                        {candidate.representativeExample}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-5">
            <p className="text-sm font-black text-indigo-950">Quy tắc ánh xạ đang áp dụng</p>

            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6 text-indigo-900">
              {currentResult.mappingRules.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ol>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4">
            <p className="text-sm font-bold text-amber-900">
              Giáo viên phải duyệt trước khi đưa vào kế hoạch chính thức.
            </p>

            <p className="mt-1 text-sm leading-6 text-amber-800">
              {currentResult.status === 'CANDIDATES_FOUND'
                ? 'Kết quả trên là tập ứng viên được truy xuất xác định từ bộ mã chuẩn. Teaching Plan AI không tự phát minh mã năng lực số và chưa sử dụng LLM để lựa chọn mã ở bước này.'
                : 'Hệ thống chưa xác định được ứng viên đủ căn cứ nên không gán mã năng lực số. Teaching Plan AI không tự phát minh mã năng lực số và chưa sử dụng LLM để lựa chọn mã ở bước này.'}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
