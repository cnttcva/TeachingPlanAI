'use client';

import type {
  EducationPlanDetail,
  EducationPlanPedagogicalSuggestionResult,
} from '@teaching-plan-ai/contracts';
import { useState } from 'react';

import { generateEducationPlanPedagogicalSuggestions } from './education-plan-client';

interface EducationPlanPedagogicalSuggestionsProps {
  readonly plan: EducationPlanDetail;
  readonly hasUnsavedContent: boolean;
}

type AiSuggestionState =
  | { readonly status: 'idle' }
  | { readonly status: 'loading' }
  | {
      readonly status: 'ready';
      readonly result: EducationPlanPedagogicalSuggestionResult;
    }
  | {
      readonly status: 'error';
      readonly message: string;
    };

function SuggestionField({ title, value }: { readonly title: string; readonly value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <h4 className="text-sm font-semibold text-slate-800">{title}</h4>
      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{value}</p>
    </div>
  );
}

export function EducationPlanPedagogicalSuggestions({
  plan,
  hasUnsavedContent,
}: EducationPlanPedagogicalSuggestionsProps) {
  const [state, setState] = useState<AiSuggestionState>({
    status: 'idle',
  });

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

  const isFinalized = plan.status === 'FINALIZED';
  const canGenerate = prerequisites.length === 0 && !isFinalized && state.status !== 'loading';

  async function handleGenerate() {
    if (!canGenerate) {
      return;
    }

    setState({
      status: 'loading',
    });

    try {
      const result = await generateEducationPlanPedagogicalSuggestions(plan.id);

      setState({
        status: 'ready',
        result,
      });
    } catch (error: unknown) {
      setState({
        status: 'error',
        message: error instanceof Error ? error.message : 'Không thể tạo đề xuất sư phạm bằng AI.',
      });
    }
  }

  return (
    <section className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
            Trợ lý AI
          </p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">
            Đề xuất sư phạm tích hợp năng lực số
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            AI chỉ đề xuất cách tổ chức hoạt động học tập, sản phẩm và đánh giá. Mã năng lực số vẫn
            do lớp truy xuất deterministic từ bộ dữ liệu chuẩn xác định.
          </p>
        </div>

        <button
          type="button"
          disabled={!canGenerate}
          onClick={() => {
            void handleGenerate();
          }}
          className="rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {state.status === 'loading' ? 'AI đang phân tích...' : 'Tạo đề xuất sư phạm bằng AI'}
        </button>
      </div>

      {isFinalized ? (
        <p className="mt-4 rounded-2xl bg-slate-100 p-4 text-sm text-slate-700">
          Kế hoạch đã chốt. Chức năng tạo đề xuất mới đang ở chế độ chỉ đọc.
        </p>
      ) : null}

      {prerequisites.length > 0 ? (
        <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-semibold text-amber-900">Chưa thể gọi AI</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-800">
            {prerequisites.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {state.status === 'error' ? (
        <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {state.message}
        </div>
      ) : null}

      {state.status === 'ready' && state.result.status === 'INSUFFICIENT_BASIS' ? (
        <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="font-semibold text-slate-900">Chưa đủ căn cứ để đề xuất tích hợp</p>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Hệ thống không gọi AI khi lớp truy xuất deterministic chưa xác định được căn cứ năng lực
            số phù hợp.
          </p>
        </div>
      ) : null}

      {state.status === 'ready' && state.result.status === 'SUGGESTIONS_GENERATED' ? (
        <div className="mt-6 space-y-6">
          {state.result.suggestions.map((suggestion, index) => (
            <article
              key={`${suggestion.candidate.componentCode}-${index}`}
              className="rounded-3xl border border-slate-200 p-5"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-slate-950 px-3 py-1 text-xs font-semibold text-white">
                  {suggestion.candidate.componentCode}
                </span>
                <h3 className="font-semibold text-slate-950">
                  {suggestion.candidate.componentName}
                </h3>
              </div>

              <p className="mt-2 text-xs text-slate-500">
                Mã và thành phần năng lực số do deterministic retrieval xác định.
              </p>

              <div className="mt-5 grid gap-3 lg:grid-cols-2">
                <SuggestionField
                  title="1. Cách tích hợp đề xuất"
                  value={suggestion.integrationSuggestion}
                />
                <SuggestionField title="2. Hoạt động học tập" value={suggestion.learningActivity} />
                <SuggestionField
                  title="3. Hành động số trực tiếp của học sinh"
                  value={suggestion.studentDigitalAction}
                />
                <SuggestionField
                  title="4. Sản phẩm / minh chứng"
                  value={suggestion.productEvidence}
                />
                <SuggestionField
                  title="5. Gợi ý đánh giá"
                  value={suggestion.assessmentSuggestion}
                />
                <SuggestionField title="6. Lý do đề xuất" value={suggestion.rationale} />
              </div>
            </article>
          ))}
        </div>
      ) : null}
    </section>
  );
}
