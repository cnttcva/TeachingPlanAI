'use client';

import type {
  EducationPlanDetail,
  EducationPlanPl3DistributionItem,
  EducationPlanPl3ElectiveTopicItem,
  EducationPlanStructuredContent,
  EducationPlanStructuredContentSnapshot,
} from '@teaching-plan-ai/contracts';

import { useRouter } from 'next/navigation';

import { useEffect, useState } from 'react';

import {
  EducationPlanRequestError,
  getEducationPlanStructuredContent,
  updateEducationPlanStructuredContent,
} from './education-plan-client';

interface EducationPlanStructuredContentEditorProps {
  readonly plan: EducationPlanDetail;
  readonly refreshKey: number;
  readonly onUpdated: (snapshot: EducationPlanStructuredContentSnapshot) => void;
}

type LoadState =
  | {
      readonly status: 'loading';
    }
  | {
      readonly status: 'ready';
    }
  | {
      readonly status: 'error';
      readonly message: string;
    };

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

function createEmptyStructuredContent(): EducationPlanStructuredContent {
  return {
    schemaVersion: 'PL3/v1',
    distribution: [],
    electiveTopics: [],
    otherDuties: [],
  };
}

function createEmptyDistributionItem(): EducationPlanPl3DistributionItem {
  return {
    lessonName: '',
    periods: 1,
    timing: '',
    teachingEquipment: '',
    teachingLocation: '',
  };
}

function createEmptyElectiveTopicItem(): EducationPlanPl3ElectiveTopicItem {
  return {
    topicName: '',
    periods: 1,
    timing: '',
    teachingEquipment: '',
    teachingLocation: '',
  };
}

function getErrorMessage(error: unknown): string {
  if (!(error instanceof EducationPlanRequestError)) {
    return 'Không thể xử lý dữ liệu Phụ lục III. Vui lòng thử lại.';
  }

  if (error.status === 400) {
    return 'Dữ liệu bảng Phụ lục III chưa hợp lệ. Kiểm tra tên bài/chuyên đề và số tiết.';
  }

  if (error.status === 404) {
    return 'Không tìm thấy Kế hoạch giáo dục này.';
  }

  if (error.status >= 500) {
    return 'Dịch vụ Kế hoạch giáo dục đang tạm thời không khả dụng.';
  }

  return 'Không thể xử lý dữ liệu Phụ lục III. Vui lòng thử lại.';
}

function hasInvalidRows(content: EducationPlanStructuredContent): boolean {
  return (
    content.distribution.some(
      (item) =>
        item.lessonName.trim().length === 0 ||
        !Number.isInteger(item.periods) ||
        item.periods < 1 ||
        item.periods > 999,
    ) ||
    content.electiveTopics.some(
      (item) =>
        item.topicName.trim().length === 0 ||
        !Number.isInteger(item.periods) ||
        item.periods < 1 ||
        item.periods > 999,
    ) ||
    content.otherDuties.some((value) => value.trim().length === 0)
  );
}

function fieldClassName(editable: boolean): string {
  return [
    'min-w-[130px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 outline-none transition',
    editable
      ? 'bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-100'
      : 'cursor-not-allowed bg-slate-100 text-slate-500',
  ].join(' ');
}

export function EducationPlanStructuredContentEditor({
  plan,
  refreshKey,
  onUpdated,
}: EducationPlanStructuredContentEditorProps) {
  const router = useRouter();

  const [loadState, setLoadState] = useState<LoadState>({
    status: 'loading',
  });

  const [saveState, setSaveState] = useState<SaveState>({
    status: 'idle',
  });

  const [content, setContent] = useState<EducationPlanStructuredContent>(
    createEmptyStructuredContent(),
  );

  const [hasPersistedProjection, setHasPersistedProjection] = useState(false);
  const [resolvedLoadRequestKey, setResolvedLoadRequestKey] = useState<string | null>(null);

  const loadRequestKey = `${plan.id}:${refreshKey}`;
  const isLoading = resolvedLoadRequestKey !== loadRequestKey;
  const editable = plan.status === 'DRAFT';

  useEffect(() => {
    let active = true;

    void getEducationPlanStructuredContent(plan.id)
      .then((snapshot) => {
        if (!active) {
          return;
        }

        setContent(snapshot.structuredContent ?? createEmptyStructuredContent());

        setHasPersistedProjection(snapshot.structuredContent !== null);

        setSaveState({
          status: 'idle',
        });

        setResolvedLoadRequestKey(loadRequestKey);

        setLoadState({
          status: 'ready',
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

        setResolvedLoadRequestKey(loadRequestKey);

        setLoadState({
          status: 'error',
          message: getErrorMessage(error),
        });
      });

    return () => {
      active = false;
    };
  }, [loadRequestKey, plan.id, router]);

  function markChanged() {
    if (saveState.status !== 'idle') {
      setSaveState({
        status: 'idle',
      });
    }
  }

  function updateDistributionItem(index: number, value: EducationPlanPl3DistributionItem) {
    setContent((current) => ({
      ...current,
      distribution: current.distribution.map((item, itemIndex) =>
        itemIndex === index ? value : item,
      ),
    }));

    markChanged();
  }

  function updateElectiveTopicItem(index: number, value: EducationPlanPl3ElectiveTopicItem) {
    setContent((current) => ({
      ...current,
      electiveTopics: current.electiveTopics.map((item, itemIndex) =>
        itemIndex === index ? value : item,
      ),
    }));

    markChanged();
  }

  function updateOtherDuty(index: number, value: string) {
    setContent((current) => ({
      ...current,
      otherDuties: current.otherDuties.map((item, itemIndex) =>
        itemIndex === index ? value : item,
      ),
    }));

    markChanged();
  }

  async function handleSave() {
    if (!editable || isLoading || loadState.status !== 'ready' || saveState.status === 'saving') {
      return;
    }

    if (hasInvalidRows(content)) {
      setSaveState({
        status: 'error',
        message:
          'Tên bài học/chuyên đề không được để trống, số tiết phải từ 1 đến 999 và nhiệm vụ khác không được là dòng trống.',
      });

      return;
    }

    setSaveState({
      status: 'saving',
    });

    try {
      const snapshot = await updateEducationPlanStructuredContent(plan.id, content);

      setContent(snapshot.structuredContent ?? createEmptyStructuredContent());

      setHasPersistedProjection(snapshot.structuredContent !== null);

      setSaveState({
        status: 'saved',
      });

      onUpdated(snapshot);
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

  if (isLoading) {
    return (
      <section className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
        <p className="text-sm text-slate-500">Đang tải cấu trúc Phụ lục III...</p>
      </section>
    );
  }

  if (loadState.status === 'error') {
    return (
      <section className="rounded-[28px] border border-red-200 bg-red-50 p-6">
        <p role="alert" className="text-sm font-semibold text-red-700">
          {loadState.message}
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-indigo-700">
            Phụ lục III
          </p>

          <h2 className="mt-2 text-xl font-black text-slate-950">
            Cấu trúc Kế hoạch giáo dục của giáo viên
          </h2>

          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
            Teaching Plan AI sử dụng đúng các trường của mẫu Phụ lục III: Bài học/Chuyên đề, Số
            tiết, Thời điểm, Thiết bị dạy học và Địa điểm dạy học. Giáo viên có thể kiểm tra và
            chỉnh sửa trước khi chốt kế hoạch.
          </p>
        </div>

        <span
          className={[
            'inline-flex shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold',
            hasPersistedProjection
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-amber-200 bg-amber-50 text-amber-700',
          ].join(' ')}
        >
          {hasPersistedProjection ? 'Đã có dữ liệu cấu trúc' : 'Chưa có dữ liệu cấu trúc'}
        </span>
      </div>

      {!hasPersistedProjection && (
        <p className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800">
          File Word hiện tại chưa có bảng Phụ lục III được nhận diện an toàn, hoặc nội dung nguồn
          vừa được thay đổi. Thầy/cô có thể nhập thủ công các dòng bên dưới.
        </p>
      )}

      <div className="mt-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-black text-slate-950">1. Phân phối chương trình</h3>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              Các bài học trong kế hoạch môn học/lớp.
            </p>
          </div>

          <button
            type="button"
            disabled={!editable}
            onClick={() => {
              setContent((current) => ({
                ...current,
                distribution: [...current.distribution, createEmptyDistributionItem()],
              }));

              markChanged();
            }}
            className="h-10 rounded-xl border border-blue-200 bg-blue-50 px-4 text-xs font-bold text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            + Thêm bài học
          </button>
        </div>

        <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200">
          <table className="min-w-[1100px] w-full border-collapse text-left">
            <thead className="bg-slate-50">
              <tr className="text-xs font-bold uppercase tracking-wide text-slate-500">
                <th className="w-16 border-b border-r border-slate-200 px-3 py-3 text-center">
                  STT
                </th>
                <th className="min-w-[260px] border-b border-r border-slate-200 px-3 py-3">
                  Bài học
                </th>
                <th className="w-28 border-b border-r border-slate-200 px-3 py-3">Số tiết</th>
                <th className="min-w-[150px] border-b border-r border-slate-200 px-3 py-3">
                  Thời điểm
                </th>
                <th className="min-w-[230px] border-b border-r border-slate-200 px-3 py-3">
                  Thiết bị dạy học
                </th>
                <th className="min-w-[190px] border-b border-r border-slate-200 px-3 py-3">
                  Địa điểm dạy học
                </th>
                <th className="w-20 border-b border-slate-200 px-3 py-3">Xóa</th>
              </tr>
            </thead>

            <tbody>
              {content.distribution.map((item, index) => (
                <tr key={`distribution-${index}`}>
                  <td className="border-r border-t border-slate-200 px-3 py-3 text-center text-sm font-bold text-slate-500">
                    {index + 1}
                  </td>

                  <td className="border-r border-t border-slate-200 p-2">
                    <input
                      value={item.lessonName}
                      maxLength={500}
                      disabled={!editable}
                      onChange={(event) => {
                        updateDistributionItem(index, {
                          ...item,
                          lessonName: event.target.value,
                        });
                      }}
                      className={fieldClassName(editable)}
                      aria-label={`Bài học ${index + 1}`}
                    />
                  </td>

                  <td className="border-r border-t border-slate-200 p-2">
                    <input
                      type="number"
                      min={1}
                      max={999}
                      value={item.periods}
                      disabled={!editable}
                      onChange={(event) => {
                        updateDistributionItem(index, {
                          ...item,
                          periods: Number(event.target.value),
                        });
                      }}
                      className={fieldClassName(editable)}
                      aria-label={`Số tiết bài học ${index + 1}`}
                    />
                  </td>

                  <td className="border-r border-t border-slate-200 p-2">
                    <input
                      value={item.timing}
                      maxLength={200}
                      disabled={!editable}
                      onChange={(event) => {
                        updateDistributionItem(index, {
                          ...item,
                          timing: event.target.value,
                        });
                      }}
                      className={fieldClassName(editable)}
                      aria-label={`Thời điểm bài học ${index + 1}`}
                    />
                  </td>

                  <td className="border-r border-t border-slate-200 p-2">
                    <input
                      value={item.teachingEquipment}
                      maxLength={1000}
                      disabled={!editable}
                      onChange={(event) => {
                        updateDistributionItem(index, {
                          ...item,
                          teachingEquipment: event.target.value,
                        });
                      }}
                      className={fieldClassName(editable)}
                      aria-label={`Thiết bị dạy học bài ${index + 1}`}
                    />
                  </td>

                  <td className="border-r border-t border-slate-200 p-2">
                    <input
                      value={item.teachingLocation}
                      maxLength={500}
                      disabled={!editable}
                      onChange={(event) => {
                        updateDistributionItem(index, {
                          ...item,
                          teachingLocation: event.target.value,
                        });
                      }}
                      className={fieldClassName(editable)}
                      aria-label={`Địa điểm dạy học bài ${index + 1}`}
                    />
                  </td>

                  <td className="border-t border-slate-200 p-2 text-center">
                    <button
                      type="button"
                      disabled={!editable}
                      onClick={() => {
                        setContent((current) => ({
                          ...current,
                          distribution: current.distribution.filter(
                            (_value, itemIndex) => itemIndex !== index,
                          ),
                        }));

                        markChanged();
                      }}
                      className="h-9 rounded-lg px-3 text-xs font-bold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Xóa
                    </button>
                  </td>
                </tr>
              ))}

              {content.distribution.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="border-t border-slate-200 px-4 py-6 text-center text-sm text-slate-400"
                  >
                    Chưa có bài học.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-black text-slate-950">2. Chuyên đề lựa chọn</h3>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              Chỉ bổ sung khi môn học có chuyên đề lựa chọn.
            </p>
          </div>

          <button
            type="button"
            disabled={!editable}
            onClick={() => {
              setContent((current) => ({
                ...current,
                electiveTopics: [...current.electiveTopics, createEmptyElectiveTopicItem()],
              }));

              markChanged();
            }}
            className="h-10 rounded-xl border border-blue-200 bg-blue-50 px-4 text-xs font-bold text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            + Thêm chuyên đề
          </button>
        </div>

        <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200">
          <table className="min-w-[1100px] w-full border-collapse text-left">
            <thead className="bg-slate-50">
              <tr className="text-xs font-bold uppercase tracking-wide text-slate-500">
                <th className="w-16 border-b border-r border-slate-200 px-3 py-3 text-center">
                  STT
                </th>
                <th className="min-w-[260px] border-b border-r border-slate-200 px-3 py-3">
                  Chuyên đề
                </th>
                <th className="w-28 border-b border-r border-slate-200 px-3 py-3">Số tiết</th>
                <th className="min-w-[150px] border-b border-r border-slate-200 px-3 py-3">
                  Thời điểm
                </th>
                <th className="min-w-[230px] border-b border-r border-slate-200 px-3 py-3">
                  Thiết bị dạy học
                </th>
                <th className="min-w-[190px] border-b border-r border-slate-200 px-3 py-3">
                  Địa điểm dạy học
                </th>
                <th className="w-20 border-b border-slate-200 px-3 py-3">Xóa</th>
              </tr>
            </thead>

            <tbody>
              {content.electiveTopics.map((item, index) => (
                <tr key={`elective-${index}`}>
                  <td className="border-r border-t border-slate-200 px-3 py-3 text-center text-sm font-bold text-slate-500">
                    {index + 1}
                  </td>

                  <td className="border-r border-t border-slate-200 p-2">
                    <input
                      value={item.topicName}
                      maxLength={500}
                      disabled={!editable}
                      onChange={(event) => {
                        updateElectiveTopicItem(index, {
                          ...item,
                          topicName: event.target.value,
                        });
                      }}
                      className={fieldClassName(editable)}
                      aria-label={`Chuyên đề ${index + 1}`}
                    />
                  </td>

                  <td className="border-r border-t border-slate-200 p-2">
                    <input
                      type="number"
                      min={1}
                      max={999}
                      value={item.periods}
                      disabled={!editable}
                      onChange={(event) => {
                        updateElectiveTopicItem(index, {
                          ...item,
                          periods: Number(event.target.value),
                        });
                      }}
                      className={fieldClassName(editable)}
                      aria-label={`Số tiết chuyên đề ${index + 1}`}
                    />
                  </td>

                  <td className="border-r border-t border-slate-200 p-2">
                    <input
                      value={item.timing}
                      maxLength={200}
                      disabled={!editable}
                      onChange={(event) => {
                        updateElectiveTopicItem(index, {
                          ...item,
                          timing: event.target.value,
                        });
                      }}
                      className={fieldClassName(editable)}
                      aria-label={`Thời điểm chuyên đề ${index + 1}`}
                    />
                  </td>

                  <td className="border-r border-t border-slate-200 p-2">
                    <input
                      value={item.teachingEquipment}
                      maxLength={1000}
                      disabled={!editable}
                      onChange={(event) => {
                        updateElectiveTopicItem(index, {
                          ...item,
                          teachingEquipment: event.target.value,
                        });
                      }}
                      className={fieldClassName(editable)}
                      aria-label={`Thiết bị dạy học chuyên đề ${index + 1}`}
                    />
                  </td>

                  <td className="border-r border-t border-slate-200 p-2">
                    <input
                      value={item.teachingLocation}
                      maxLength={500}
                      disabled={!editable}
                      onChange={(event) => {
                        updateElectiveTopicItem(index, {
                          ...item,
                          teachingLocation: event.target.value,
                        });
                      }}
                      className={fieldClassName(editable)}
                      aria-label={`Địa điểm chuyên đề ${index + 1}`}
                    />
                  </td>

                  <td className="border-t border-slate-200 p-2 text-center">
                    <button
                      type="button"
                      disabled={!editable}
                      onClick={() => {
                        setContent((current) => ({
                          ...current,
                          electiveTopics: current.electiveTopics.filter(
                            (_value, itemIndex) => itemIndex !== index,
                          ),
                        }));

                        markChanged();
                      }}
                      className="h-9 rounded-lg px-3 text-xs font-bold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Xóa
                    </button>
                  </td>
                </tr>
              ))}

              {content.electiveTopics.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="border-t border-slate-200 px-4 py-6 text-center text-sm text-slate-400"
                  >
                    Chưa có chuyên đề lựa chọn.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-black text-slate-950">II. Nhiệm vụ khác</h3>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              Các nhiệm vụ khác của giáo viên nếu có.
            </p>
          </div>

          <button
            type="button"
            disabled={!editable}
            onClick={() => {
              setContent((current) => ({
                ...current,
                otherDuties: [...current.otherDuties, ''],
              }));

              markChanged();
            }}
            className="h-10 rounded-xl border border-blue-200 bg-blue-50 px-4 text-xs font-bold text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            + Thêm nhiệm vụ
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {content.otherDuties.map((value, index) => (
            <div key={`duty-${index}`} className="flex items-start gap-2">
              <span className="mt-3 w-7 shrink-0 text-center text-sm font-bold text-slate-400">
                {index + 1}.
              </span>

              <textarea
                rows={2}
                maxLength={1000}
                value={value}
                disabled={!editable}
                onChange={(event) => {
                  updateOtherDuty(index, event.target.value);
                }}
                className={[fieldClassName(editable), 'min-h-[72px] resize-y'].join(' ')}
                aria-label={`Nhiệm vụ khác ${index + 1}`}
              />

              <button
                type="button"
                disabled={!editable}
                onClick={() => {
                  setContent((current) => ({
                    ...current,
                    otherDuties: current.otherDuties.filter(
                      (_item, itemIndex) => itemIndex !== index,
                    ),
                  }));

                  markChanged();
                }}
                className="mt-2 h-9 shrink-0 rounded-lg px-3 text-xs font-bold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Xóa
              </button>
            </div>
          ))}

          {content.otherDuties.length === 0 && (
            <p className="rounded-2xl border border-dashed border-slate-200 px-4 py-5 text-center text-sm text-slate-400">
              Chưa có nhiệm vụ khác.
            </p>
          )}
        </div>
      </div>

      {saveState.status === 'error' && (
        <p
          role="alert"
          className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {saveState.message}
        </p>
      )}

      {saveState.status === 'saved' && (
        <p
          role="status"
          className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700"
        >
          Đã lưu cấu trúc Phụ lục III.
        </p>
      )}

      {!editable && (
        <p className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
          Kế hoạch đã chốt nên dữ liệu Phụ lục III chỉ được xem.
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs leading-5 text-slate-400">
          Không bổ sung cột Năng lực số ngoài cấu trúc mẫu Phụ lục III.
        </p>

        <button
          type="button"
          disabled={!editable || saveState.status === 'saving'}
          onClick={() => {
            void handleSave();
          }}
          className="flex h-11 items-center justify-center rounded-2xl bg-indigo-700 px-6 text-sm font-bold text-white shadow-lg shadow-indigo-700/20 transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saveState.status === 'saving' ? 'Đang lưu Phụ lục III...' : 'Lưu cấu trúc Phụ lục III'}
        </button>
      </div>
    </section>
  );
}
