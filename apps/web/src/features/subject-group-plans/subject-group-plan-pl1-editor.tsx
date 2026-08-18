'use client';

import type {
  SubjectGroupPlan,
  SubjectGroupPlanAggregationPreview,
  SubjectGroupPlanPl1RequirementSuggestionsSnapshot,
  SubjectGroupPlanStructuredContent,
  SubjectGroupPl1PeriodicAssessmentType,
} from '@teaching-plan-ai/contracts';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import {
  finalizeSubjectGroupPlan,
  getSubjectGroupPlanPl1RequirementSuggestions,
  getSubjectGroupPlanStructuredContent,
  SubjectGroupPlanRequestError,
  updateSubjectGroupPlanStructuredContent,
} from './subject-group-plan-client';

interface SubjectGroupPlanPl1EditorProps {
  readonly plan: SubjectGroupPlan;
  readonly aggregation: SubjectGroupPlanAggregationPreview;
  readonly onFinalized: () => void | Promise<void>;
}

type Pl1Document = SubjectGroupPlanStructuredContent['documents'][number];
type Pl1Situation = Pl1Document['situation'];
type Pl1EquipmentItem = Pl1Situation['equipment'][number];
type Pl1FacilityItem = Pl1Situation['facilities'][number];
type Pl1AssessmentItem = Pl1Document['periodicAssessments'][number];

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
      readonly status: 'projection-loaded';
    }
  | {
      readonly status: 'error';
      readonly message: string;
    };

type FinalizeState =
  | {
      readonly status: 'idle';
    }
  | {
      readonly status: 'finalizing';
    }
  | {
      readonly status: 'finalized';
    }
  | {
      readonly status: 'error';
      readonly message: string;
    };
type RequirementSuggestionState =
  | {
      readonly status: 'loading';
    }
  | {
      readonly status: 'ready';
      readonly snapshot: SubjectGroupPlanPl1RequirementSuggestionsSnapshot;
    }
  | {
      readonly status: 'error';
      readonly message: string;
    };

type Pl1DistributionItem = Pl1Document['distribution'][number];

type Pl1RequirementSuggestionDocument =
  SubjectGroupPlanPl1RequirementSuggestionsSnapshot['documents'][number];

type Pl1RequirementSuggestion =
  Pl1RequirementSuggestionDocument['distribution'][number];

type Pl1MatchedRequirementSuggestion = Extract<
  Pl1RequirementSuggestion,
  { readonly status: 'MATCHED' }
>;

type Pl1RequirementTaxonomyDocument =
  SubjectGroupPlanPl1RequirementSuggestionsSnapshot['taxonomyDocuments'][number];

type RequirementSuggestionResolution =
  | {
      readonly status: 'MATCHED';
      readonly suggestion: Pl1MatchedRequirementSuggestion;
    }
  | {
      readonly status: 'NO_MATCH';
    }
  | {
      readonly status: 'STALE';
    };

type RequirementReviewState =
  | {
      readonly status:
        | 'idle'
        | 'accepted'
        | 'edited'
        | 'skipped'
        | 'manual';
    }
  | {
      readonly status: 'editing';
      readonly draftText: string;
    };

type RequirementReviewStates = {
  readonly [key: string]: RequirementReviewState | undefined;
};

const assessmentTypes: readonly SubjectGroupPl1PeriodicAssessmentType[] = [
  'MIDTERM_1',
  'FINAL_1',
  'MIDTERM_2',
  'FINAL_2',
];

const assessmentLabels: Record<SubjectGroupPl1PeriodicAssessmentType, string> = {
  MIDTERM_1: 'Giữa học kỳ I',
  FINAL_1: 'Cuối học kỳ I',
  MIDTERM_2: 'Giữa học kỳ II',
  FINAL_2: 'Cuối học kỳ II',
};

function createEmptyContent(): SubjectGroupPlanStructuredContent {
  return {
    schemaVersion: 'PL1/v1',
    documents: [],
  };
}

function createEmptyEquipment(): Pl1EquipmentItem {
  return {
    name: '',
    quantity: null,
    experimentPracticeLessons: '',
    notes: '',
  };
}

function createEmptyFacility(): Pl1FacilityItem {
  return {
    name: '',
    quantity: null,
    usageScope: '',
    notes: '',
  };
}

function createAssessment(type: SubjectGroupPl1PeriodicAssessmentType): Pl1AssessmentItem {
  return {
    type,
    duration: '',
    timing: '',
    requirements: [],
    format: '',
  };
}

function fieldClassName(editable: boolean): string {
  return [
    'w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 outline-none transition',
    editable
      ? 'bg-white focus:border-violet-500 focus:ring-4 focus:ring-violet-100'
      : 'cursor-not-allowed bg-slate-100 text-slate-500',
  ].join(' ');
}

function readNullableCount(value: string): number | null {
  if (value.trim().length === 0) {
    return null;
  }

  return Number(value);
}

function isInvalidCount(value: number | null): boolean {
  return (
    value !== null &&
    (!Number.isSafeInteger(value) || value < 0 || value > 1_000_000)
  );
}

function requirementsToText(requirements: readonly string[]): string {
  return requirements.join('\n');
}

function textToRequirements(value: string): readonly string[] {
  return value
    .split(/\r?\n/u)
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function hasInvalidRequirements(requirements: readonly string[]): boolean {
  return requirements.some(
    (requirement) =>
      requirement.trim().length === 0 ||
      requirement.length > 2_000,
  );
}

function hasInvalidContent(content: SubjectGroupPlanStructuredContent): boolean {
  if (content.documents.length === 0) {
    return true;
  }

  return content.documents.some((document) => {
    const situation = document.situation;
    const staff = situation.teachingStaff;
    const professionalStandard = staff.professionalStandard;

    if (
      document.subjectName.trim().length === 0 ||
      !Number.isSafeInteger(document.gradeLevel) ||
      document.gradeLevel < 1 ||
      document.gradeLevel > 12 ||
      isInvalidCount(situation.classCount) ||
      isInvalidCount(situation.studentCount) ||
      isInvalidCount(situation.electiveStudentCount) ||
      isInvalidCount(staff.teacherCount) ||
      isInvalidCount(staff.collegeCount) ||
      isInvalidCount(staff.universityCount) ||
      isInvalidCount(staff.postgraduateCount) ||
      isInvalidCount(professionalStandard.good) ||
      isInvalidCount(professionalStandard.fair) ||
      isInvalidCount(professionalStandard.satisfactory) ||
      isInvalidCount(professionalStandard.unsatisfactory)
    ) {
      return true;
    }

    if (
      situation.equipment.some(
        (item) =>
          item.name.trim().length === 0 ||
          item.name.length > 500 ||
          isInvalidCount(item.quantity) ||
          item.experimentPracticeLessons.length > 2_000 ||
          item.notes.length > 2_000,
      ) ||
      situation.facilities.some(
        (item) =>
          item.name.trim().length === 0 ||
          item.name.length > 500 ||
          isInvalidCount(item.quantity) ||
          item.usageScope.length > 2_000 ||
          item.notes.length > 2_000,
      )
    ) {
      return true;
    }

    if (
      document.distribution.some(
        (item) =>
          item.lessonName.trim().length === 0 ||
          !Number.isSafeInteger(item.periods) ||
          item.periods < 1 ||
          item.periods > 999 ||
          hasInvalidRequirements(item.requirements),
      ) ||
      document.electiveTopics.some(
        (item) =>
          item.topicName.trim().length === 0 ||
          !Number.isSafeInteger(item.periods) ||
          item.periods < 1 ||
          item.periods > 999 ||
          hasInvalidRequirements(item.requirements),
      )
    ) {
      return true;
    }

    const assessmentTypesSeen = new Set<SubjectGroupPl1PeriodicAssessmentType>();

    for (const assessment of document.periodicAssessments) {
      if (
        assessmentTypesSeen.has(assessment.type) ||
        assessment.duration.length > 2_000 ||
        assessment.timing.length > 2_000 ||
        assessment.format.length > 2_000 ||
        hasInvalidRequirements(assessment.requirements)
      ) {
        return true;
      }

      assessmentTypesSeen.add(assessment.type);
    }

    return document.otherContents.some(
      (item) =>
        item.trim().length === 0 ||
        item.length > 2_000,
    );
  });
}

function countDistributionItemsWithoutRequirements(
  content: SubjectGroupPlanStructuredContent,
): number {
  return content.documents.reduce(
    (count, document) =>
      count +
      document.distribution.filter(
        (item) => item.requirements.length === 0,
      ).length,
    0,
  );
}

function getErrorMessage(error: unknown): string {
  if (!(error instanceof SubjectGroupPlanRequestError)) {
    return 'Không thể xử lý nội dung Phụ lục I. Vui lòng thử lại.';
  }

  if (error.status === 400) {
    return 'Dữ liệu Phụ lục I chưa hợp lệ. Kiểm tra các trường vừa nhập.';
  }

  if (error.status === 403) {
    return 'Tài khoản hiện không có quyền cập nhật Phụ lục I này.';
  }

  if (error.status === 409) {
    return error.message;
  }

  if (error.status >= 500) {
    return 'Dịch vụ Phụ lục I đang tạm thời không khả dụng.';
  }

  return error.message;
}

function requirementReviewKey(
  documentIndex: number,
  distributionIndex: number,
): string {
  return `${documentIndex}:${distributionIndex}`;
}

const explicitEnglishSkillTopics = [
  { topicCode: 'L', pattern: /\blistening\b/iu },
  { topicCode: 'S', pattern: /\b(?:speaking|pronunciation)\b/iu },
  { topicCode: 'R', pattern: /\breading\b/iu },
  { topicCode: 'W', pattern: /\bwriting\b/iu },
] as const;

function resolveExplicitEnglishSkillTopicCodes(
  subjectName: string,
  lessonName: string,
): readonly string[] {
  if (subjectName !== 'Tiếng Anh') {
    return [];
  }

  return explicitEnglishSkillTopics
    .filter(({ pattern }) => pattern.test(lessonName))
    .map(({ topicCode }) => topicCode);
}

function resolveRequirementTaxonomyDocument(
  snapshot: SubjectGroupPlanPl1RequirementSuggestionsSnapshot,
  persistedPlanRevision: number | null,
  planId: string,
  document: Pl1Document,
  documentIndex: number,
): Pl1RequirementTaxonomyDocument | null {
  if (
    snapshot.subjectGroupPlanId !== planId ||
    snapshot.planRevision !== persistedPlanRevision
  ) {
    return null;
  }

  const matches = snapshot.taxonomyDocuments.filter(
    (candidate) =>
      candidate.documentIndex === documentIndex &&
      candidate.subjectName === document.subjectName &&
      candidate.gradeLevel === document.gradeLevel,
  );

  return matches.length === 1 ? (matches[0] ?? null) : null;
}

function resolveRequirementSuggestion(
  snapshot: SubjectGroupPlanPl1RequirementSuggestionsSnapshot,
  persistedPlanRevision: number | null,
  planId: string,
  document: Pl1Document,
  documentIndex: number,
  item: Pl1DistributionItem,
  distributionIndex: number,
): RequirementSuggestionResolution {
  if (
    snapshot.subjectGroupPlanId !== planId ||
    snapshot.planRevision !== persistedPlanRevision
  ) {
    return {
      status: 'STALE',
    };
  }

  const matchingDocuments = snapshot.documents.filter(
    (candidate) => candidate.documentIndex === documentIndex,
  );

  if (matchingDocuments.length !== 1) {
    return {
      status: 'STALE',
    };
  }

  const suggestionDocument = matchingDocuments[0];

  if (
    suggestionDocument === undefined ||
    suggestionDocument.subjectName !== document.subjectName ||
    suggestionDocument.gradeLevel !== document.gradeLevel
  ) {
    return {
      status: 'STALE',
    };
  }

  const matchingSuggestions = suggestionDocument.distribution.filter(
    (candidate) => candidate.distributionIndex === distributionIndex,
  );

  if (matchingSuggestions.length !== 1) {
    return {
      status: 'STALE',
    };
  }

  const suggestion = matchingSuggestions[0];

  if (
    suggestion === undefined ||
    suggestion.lessonName !== item.lessonName
  ) {
    return {
      status: 'STALE',
    };
  }

  if (suggestion.status === 'NO_MATCH') {
    return {
      status: 'NO_MATCH',
    };
  }

  return {
    status: 'MATCHED',
    suggestion,
  };
}

export function SubjectGroupPlanPl1Editor({
  plan,
  aggregation,
  onFinalized,
}: SubjectGroupPlanPl1EditorProps) {
  return (
    <SubjectGroupPlanPl1EditorStateful
      key={plan.id}
      plan={plan}
      aggregation={aggregation}
      onFinalized={onFinalized}
    />
  );
}

function SubjectGroupPlanPl1EditorStateful({
  plan,
  aggregation,
  onFinalized,
}: SubjectGroupPlanPl1EditorProps) {
  const router = useRouter();

  const [loadState, setLoadState] = useState<LoadState>({
    status: 'loading',
  });

  const [saveState, setSaveState] = useState<SaveState>({
    status: 'idle',
  });

  const [finalizeState, setFinalizeState] = useState<FinalizeState>({
    status: 'idle',
  });

  const [content, setContent] =
    useState<SubjectGroupPlanStructuredContent>(createEmptyContent());

  const [hasPersistedContent, setHasPersistedContent] = useState(false);

  const [persistedPlanRevision, setPersistedPlanRevision] =
    useState<number | null>(null);

  const [requirementSuggestionState, setRequirementSuggestionState] =
    useState<RequirementSuggestionState>({
      status: 'loading',
    });

  const [requirementReviewStates, setRequirementReviewStates] =
    useState<RequirementReviewStates>({});

  const editable =
    plan.status === 'DRAFT' &&
    finalizeState.status !== 'finalizing' &&
    finalizeState.status !== 'finalized';

  const projection =
    aggregation.status === 'READY'
      ? aggregation.projection.structuredContent
      : null;

  useEffect(() => {
    let active = true;

    void getSubjectGroupPlanStructuredContent(plan.id)
      .then((snapshot) => {
        if (!active) {
          return;
        }

        const loadedContent =
          snapshot.structuredContent ?? createEmptyContent();

        setContent(loadedContent);

        setHasPersistedContent(
          snapshot.structuredContent !== null,
        );

        setPersistedPlanRevision(snapshot.planRevision);

        setSaveState({
          status: 'idle',
        });

        setLoadState({
          status: 'ready',
        });

        setRequirementSuggestionState({
          status: 'loading',
        });

        void getSubjectGroupPlanPl1RequirementSuggestions(
          plan.id,
          loadedContent,
        )
          .then((suggestionSnapshot) => {
            if (!active) {
              return;
            }

            setRequirementSuggestionState({
              status: 'ready',
              snapshot: suggestionSnapshot,
            });
          })
          .catch((error: unknown) => {
            if (!active) {
              return;
            }

            if (
              error instanceof SubjectGroupPlanRequestError &&
              error.status === 401
            ) {
              router.replace('/login');
              return;
            }

            setRequirementSuggestionState({
              status: 'error',
              message: getErrorMessage(error),
            });
          });
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }

        if (
          error instanceof SubjectGroupPlanRequestError &&
          error.status === 401
        ) {
          router.replace('/login');
          return;
        }

        setLoadState({
          status: 'error',
          message: getErrorMessage(error),
        });
      });

    return () => {
      active = false;
    };
  }, [plan.id, router]);
  function markChanged() {
    if (saveState.status !== 'idle') {
      setSaveState({
        status: 'idle',
      });
    }
  }

  function updateDocument(
    documentIndex: number,
    updater: (document: Pl1Document) => Pl1Document,
  ) {
    setContent((current) => ({
      ...current,
      documents: current.documents.map((document, index) =>
        index === documentIndex
          ? updater(document)
          : document,
      ),
    }));

    markChanged();
  }

  function setRequirementReviewState(
    documentIndex: number,
    distributionIndex: number,
    state: RequirementReviewState,
  ) {
    const key = requirementReviewKey(
      documentIndex,
      distributionIndex,
    );

    setRequirementReviewStates((current) => ({
      ...current,
      [key]: state,
    }));
  }

  function readMatchedRequirementSuggestion(
    documentIndex: number,
    distributionIndex: number,
  ): Pl1MatchedRequirementSuggestion | null {
    if (requirementSuggestionState.status !== 'ready') {
      return null;
    }

    const document = content.documents[documentIndex];

    if (document === undefined) {
      return null;
    }

    const item = document.distribution[distributionIndex];

    if (item === undefined) {
      return null;
    }

    const resolution = resolveRequirementSuggestion(
      requirementSuggestionState.snapshot,
      persistedPlanRevision,
      plan.id,
      document,
      documentIndex,
      item,
      distributionIndex,
    );

    return resolution.status === 'MATCHED'
      ? resolution.suggestion
      : null;
  }

  function replaceDistributionRequirements(
    documentIndex: number,
    distributionIndex: number,
    requirements: readonly string[],
  ) {
    updateDocument(documentIndex, (current) => ({
      ...current,
      distribution: current.distribution.map((candidate, index) =>
        index === distributionIndex
          ? {
              ...candidate,
              requirements: [...requirements],
            }
          : candidate,
      ),
    }));
  }

  function handleAppendRequirementKnowledgeCard(
    documentIndex: number,
    distributionIndex: number,
    suggestedRequirements: readonly string[],
  ) {
    if (!editable || suggestedRequirements.length === 0) {
      return;
    }

    const item = content.documents[documentIndex]?.distribution[distributionIndex];

    if (item === undefined) {
      return;
    }

    const mergedRequirements = [...item.requirements];

    for (const requirement of suggestedRequirements) {
      if (!mergedRequirements.includes(requirement)) {
        mergedRequirements.push(requirement);
      }
    }

    if (mergedRequirements.length === item.requirements.length) {
      return;
    }

    replaceDistributionRequirements(
      documentIndex,
      distributionIndex,
      mergedRequirements,
    );

    setRequirementReviewState(documentIndex, distributionIndex, {
      status: 'manual',
    });
  }

  function handleAcceptRequirementSuggestion(
    documentIndex: number,
    distributionIndex: number,
  ) {
    if (!editable) {
      return;
    }

    const document = content.documents[documentIndex];
    const item = document?.distribution[distributionIndex];

    if (item === undefined || item.requirements.length > 0) {
      return;
    }

    const suggestion = readMatchedRequirementSuggestion(
      documentIndex,
      distributionIndex,
    );

    if (suggestion === null) {
      return;
    }

    replaceDistributionRequirements(
      documentIndex,
      distributionIndex,
      suggestion.suggestedRequirements,
    );

    setRequirementReviewState(
      documentIndex,
      distributionIndex,
      {
        status: 'accepted',
      },
    );
  }

  function handleStartRequirementSuggestionEdit(
    documentIndex: number,
    distributionIndex: number,
  ) {
    if (!editable) {
      return;
    }

    const suggestion = readMatchedRequirementSuggestion(
      documentIndex,
      distributionIndex,
    );

    if (suggestion === null) {
      return;
    }

    setRequirementReviewState(
      documentIndex,
      distributionIndex,
      {
        status: 'editing',
        draftText: requirementsToText(
          suggestion.suggestedRequirements,
        ),
      },
    );
  }

  function handleCancelRequirementSuggestionEdit(
    documentIndex: number,
    distributionIndex: number,
  ) {
    const document = content.documents[documentIndex];
    const item = document?.distribution[distributionIndex];

    setRequirementReviewState(
      documentIndex,
      distributionIndex,
      {
        status:
          item !== undefined && item.requirements.length > 0
            ? 'manual'
            : 'idle',
      },
    );
  }

  function handleApplyEditedRequirementSuggestion(
    documentIndex: number,
    distributionIndex: number,
  ) {
    if (!editable) {
      return;
    }

    const key = requirementReviewKey(
      documentIndex,
      distributionIndex,
    );

    const reviewState = requirementReviewStates[key];

    if (reviewState?.status !== 'editing') {
      return;
    }

    if (
      readMatchedRequirementSuggestion(
        documentIndex,
        distributionIndex,
      ) === null
    ) {
      return;
    }

    const requirements = textToRequirements(
      reviewState.draftText,
    );

    if (
      requirements.length === 0 ||
      hasInvalidRequirements(requirements)
    ) {
      return;
    }

    replaceDistributionRequirements(
      documentIndex,
      distributionIndex,
      requirements,
    );

    setRequirementReviewState(
      documentIndex,
      distributionIndex,
      {
        status: 'edited',
      },
    );
  }

  function handleSkipRequirementSuggestion(
    documentIndex: number,
    distributionIndex: number,
  ) {
    if (
      !editable ||
      readMatchedRequirementSuggestion(
        documentIndex,
        distributionIndex,
      ) === null
    ) {
      return;
    }

    setRequirementReviewState(
      documentIndex,
      distributionIndex,
      {
        status: 'skipped',
      },
    );
  }

  function updateSituation(
    documentIndex: number,
    updater: (situation: Pl1Situation) => Pl1Situation,
  ) {
    updateDocument(documentIndex, (document) => ({
      ...document,
      situation: updater(document.situation),
    }));
  }

  function handleLoadProjection() {
    if (!editable || projection === null) {
      return;
    }

    const projectedContent = structuredClone(projection);

    setContent(projectedContent);

    setRequirementReviewStates({});

    setSaveState({
      status: 'projection-loaded',
    });

    setRequirementSuggestionState({
      status: 'loading',
    });

    void getSubjectGroupPlanPl1RequirementSuggestions(
      plan.id,
      projectedContent,
    )
      .then((snapshot) => {
        setRequirementSuggestionState({
          status: 'ready',
          snapshot,
        });
      })
      .catch((error: unknown) => {
        if (
          error instanceof SubjectGroupPlanRequestError &&
          error.status === 401
        ) {
          router.replace('/login');
          return;
        }

        setRequirementSuggestionState({
          status: 'error',
          message: getErrorMessage(error),
        });
      });
  }
  async function handleSave() {
    if (
      !editable ||
      loadState.status !== 'ready' ||
      saveState.status === 'saving'
    ) {
      return;
    }

    if (hasInvalidContent(content)) {
      setSaveState({
        status: 'error',
        message:
          'Phụ lục I còn dữ liệu chưa hợp lệ. Kiểm tra số lượng, tên thiết bị/phòng học, yêu cầu cần đạt và các nội dung vừa nhập.',
      });

      return;
    }

    setSaveState({
      status: 'saving',
    });

    try {
      const snapshot =
        await updateSubjectGroupPlanStructuredContent(
          plan.id,
          content,
        );

      const savedContent =
        snapshot.structuredContent ?? createEmptyContent();

      setContent(savedContent);

      setHasPersistedContent(
        snapshot.structuredContent !== null,
      );

      setPersistedPlanRevision(snapshot.planRevision);

      setRequirementReviewStates({});

      setSaveState({
        status: 'saved',
      });

      setRequirementSuggestionState({
        status: 'loading',
      });

      try {
        const suggestionSnapshot =
          await getSubjectGroupPlanPl1RequirementSuggestions(
            plan.id,
            savedContent,
          );

        setRequirementSuggestionState({
          status: 'ready',
          snapshot: suggestionSnapshot,
        });
      } catch (suggestionError: unknown) {
        if (
          suggestionError instanceof SubjectGroupPlanRequestError &&
          suggestionError.status === 401
        ) {
          router.replace('/login');
          return;
        }

        setRequirementSuggestionState({
          status: 'error',
          message: getErrorMessage(suggestionError),
        });
      }
    } catch (error: unknown) {
      if (
        error instanceof SubjectGroupPlanRequestError &&
        error.status === 401
      ) {
        router.replace('/login');
        return;
      }

      setSaveState({
        status: 'error',
        message: getErrorMessage(error),
      });
    }
  }
  async function handleFinalize() {
    if (
      !editable ||
      loadState.status !== 'ready' ||
      saveState.status === 'saving' ||
      content.documents.length === 0
    ) {
      return;
    }

    if (hasInvalidContent(content)) {
      setFinalizeState({
        status: 'error',
        message:
          'Phụ lục I còn dữ liệu chưa hợp lệ. Kiểm tra nội dung trước khi chốt.',
      });
      return;
    }

    const emptyRequirementCount =
      countDistributionItemsWithoutRequirements(content);

    const confirmationMessage =
      emptyRequirementCount > 0
        ? `Còn ${emptyRequirementCount} bài học đang để trống Yêu cầu cần đạt. Hệ thống vẫn cho phép chốt vì Tổ trưởng có thể chủ động để trống hoặc bỏ qua gợi ý. Nội dung hiện tại sẽ được lưu và khóa chỉnh sửa. Vẫn chốt Phụ lục I?`
        : 'Chốt Phụ lục I? Nội dung hiện tại sẽ được lưu trước khi khóa chỉnh sửa. Sau khi chốt, không thể tiếp tục chỉnh sửa.';

    const confirmed = window.confirm(confirmationMessage);

    if (!confirmed) {
      return;
    }

    setFinalizeState({
      status: 'finalizing',
    });

    try {
      const snapshot = await updateSubjectGroupPlanStructuredContent(
        plan.id,
        content,
      );

      setContent(
        snapshot.structuredContent ?? createEmptyContent(),
      );

      setHasPersistedContent(
        snapshot.structuredContent !== null,
      );

      setPersistedPlanRevision(snapshot.planRevision);
      setRequirementReviewStates({});

      setSaveState({
        status: 'saved',
      });

      const finalizedPlan = await finalizeSubjectGroupPlan(plan.id);

      if (finalizedPlan.status !== 'FINALIZED') {
        throw new Error('Subject Group Plan finalize response did not become FINALIZED.');
      }

      setFinalizeState({
        status: 'finalized',
      });

      void onFinalized();
    } catch (error: unknown) {
      if (
        error instanceof SubjectGroupPlanRequestError &&
        error.status === 401
      ) {
        router.replace('/login');
        return;
      }

      setFinalizeState({
        status: 'error',
        message: getErrorMessage(error),
      });
    }
  }
  if (loadState.status === 'loading') {
    return (
      <section className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-sm text-slate-500">
          Đang tải bản nháp Phụ lục I...
        </p>
      </section>
    );
  }

  if (loadState.status === 'error') {
    return (
      <section className="rounded-[28px] border border-red-200 bg-red-50 p-6">
        <p
          role="alert"
          className="text-sm font-semibold text-red-700"
        >
          {loadState.message}
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-start">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-indigo-700">
            Hoàn thiện Phụ lục I
          </p>

          <h2 className="mt-2 text-xl font-black text-slate-950">
            Bản nháp Kế hoạch dạy học của tổ chuyên môn
          </h2>

          <p className="mt-2 max-w-4xl text-sm leading-6 text-slate-500">
            Bài học và số tiết được lấy từ phương án Phụ lục III đã
            xác định. Tổ trưởng hoàn thiện đặc điểm tình hình, yêu cầu
            cần đạt, kiểm tra định kỳ và các nội dung còn thiếu trước
            khi lưu Phụ lục I.
          </p>
        </div>

        <span
          className={[
            'inline-flex w-fit rounded-full border px-3 py-1.5 text-xs font-bold',
            hasPersistedContent
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-amber-200 bg-amber-50 text-amber-700',
          ].join(' ')}
        >
          {hasPersistedContent
            ? 'Đã lưu Phụ lục I'
            : 'Chưa lưu Phụ lục I'}
        </span>
      </div>

      <div className="mt-5 rounded-2xl border border-violet-100 bg-violet-50/60 p-4">
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div>
            <p className="text-sm font-bold text-slate-900">
              Kết quả tổng hợp từ Phụ lục III
            </p>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              Nạp kết quả tổng hợp sẽ đưa dữ liệu vào bản nháp đang mở.
              Các thay đổi chỉ được lưu khi bấm “Lưu Phụ lục I”.
            </p>
          </div>

          <button
            type="button"
            disabled={
              !editable ||
              projection === null ||
              saveState.status === 'saving'
            }
            onClick={handleLoadProjection}
            className="h-11 shrink-0 rounded-xl bg-violet-700 px-5 text-sm font-bold text-white transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Nạp dữ liệu từ Phụ lục III
          </button>
        </div>

        {projection === null && (
          <p className="mt-3 text-xs font-semibold text-red-700">
            Chưa thể nạp dữ liệu. Cần xử lý hết xung đột nguồn
            Phụ lục III trước.
          </p>
        )}
      </div>

      {saveState.status === 'projection-loaded' && (
        <p
          role="status"
          className="mt-4 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-700"
        >
          Đã nạp dữ liệu tổng hợp vào bản nháp. Các thay đổi chưa
          được lưu.
        </p>
      )}

      {content.documents.length === 0 && (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500">
          Bản nháp chưa có tài liệu môn học/khối lớp. Hãy nạp kết quả
          tổng hợp từ Phụ lục III.
        </div>
      )}

      <div className="mt-6 space-y-8">
        {content.documents.map((document, documentIndex) => {
          const situation = document.situation;
          const staff = situation.teachingStaff;
          const standard = staff.professionalStandard;

          return (
            <article
              key={`${document.subjectName}:${document.gradeLevel}`}
              className="rounded-3xl border border-slate-200 p-5 sm:p-6"
            >
              <div>
                <h3 className="text-lg font-black text-slate-950">
                  {document.subjectName} · Khối {document.gradeLevel}
                </h3>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Tên môn và khối lớp được giữ theo nguồn tổng hợp.
                </p>
              </div>

              <div className="mt-6">
                <h4 className="text-base font-black text-slate-950">
                  I. Đặc điểm tình hình
                </h4>

                <div className="mt-4 grid gap-4 md:grid-cols-3">
                  <label>
                    <span className="mb-1.5 block text-xs font-bold text-slate-600">
                      Số lớp
                    </span>

                    <input
                      type="number"
                      min={0}
                      max={1000000}
                      value={situation.classCount ?? ''}
                      disabled={!editable}
                      onChange={(event) => {
                        updateSituation(
                          documentIndex,
                          (current) => ({
                            ...current,
                            classCount: readNullableCount(
                              event.target.value,
                            ),
                          }),
                        );
                      }}
                      className={fieldClassName(editable)}
                    />
                  </label>

                  <label>
                    <span className="mb-1.5 block text-xs font-bold text-slate-600">
                      Số học sinh
                    </span>

                    <input
                      type="number"
                      min={0}
                      max={1000000}
                      value={situation.studentCount ?? ''}
                      disabled={!editable}
                      onChange={(event) => {
                        updateSituation(
                          documentIndex,
                          (current) => ({
                            ...current,
                            studentCount: readNullableCount(
                              event.target.value,
                            ),
                          }),
                        );
                      }}
                      className={fieldClassName(editable)}
                    />
                  </label>

                  <label>
                    <span className="mb-1.5 block text-xs font-bold text-slate-600">
                      Học sinh học chuyên đề lựa chọn
                    </span>

                    <input
                      type="number"
                      min={0}
                      max={1000000}
                      value={situation.electiveStudentCount ?? ''}
                      disabled={!editable}
                      onChange={(event) => {
                        updateSituation(
                          documentIndex,
                          (current) => ({
                            ...current,
                            electiveStudentCount:
                              readNullableCount(
                                event.target.value,
                              ),
                          }),
                        );
                      }}
                      className={fieldClassName(editable)}
                    />
                  </label>
                </div>

                <h5 className="mt-6 text-sm font-black text-slate-900">
                  Đội ngũ giáo viên
                </h5>

                <div className="mt-3 grid gap-4 md:grid-cols-4">
                  {([
                    ['teacherCount', 'Tổng số giáo viên'],
                    ['collegeCount', 'Trình độ cao đẳng'],
                    ['universityCount', 'Trình độ đại học'],
                    ['postgraduateCount', 'Sau đại học'],
                  ] as const).map(([key, label]) => (
                    <label key={key}>
                      <span className="mb-1.5 block text-xs font-bold text-slate-600">
                        {label}
                      </span>

                      <input
                        type="number"
                        min={0}
                        max={1000000}
                        value={
                          staff[
                            key as keyof Pick<
                              typeof staff,
                              | 'teacherCount'
                              | 'collegeCount'
                              | 'universityCount'
                              | 'postgraduateCount'
                            >
                          ] ?? ''
                        }
                        disabled={!editable}
                        onChange={(event) => {
                          updateSituation(
                            documentIndex,
                            (current) => ({
                              ...current,
                              teachingStaff: {
                                ...current.teachingStaff,
                                [key]: readNullableCount(
                                  event.target.value,
                                ),
                              },
                            }),
                          );
                        }}
                        className={fieldClassName(editable)}
                      />
                    </label>
                  ))}
                </div>

                <h5 className="mt-6 text-sm font-black text-slate-900">
                  Chuẩn nghề nghiệp
                </h5>

                <div className="mt-3 grid gap-4 md:grid-cols-4">
                  {([
                    ['good', 'Tốt'],
                    ['fair', 'Khá'],
                    ['satisfactory', 'Đạt'],
                    ['unsatisfactory', 'Chưa đạt'],
                  ] as const).map(([key, label]) => (
                    <label key={key}>
                      <span className="mb-1.5 block text-xs font-bold text-slate-600">
                        {label}
                      </span>

                      <input
                        type="number"
                        min={0}
                        max={1000000}
                        value={
                          standard[
                            key as keyof typeof standard
                          ] ?? ''
                        }
                        disabled={!editable}
                        onChange={(event) => {
                          updateSituation(
                            documentIndex,
                            (current) => ({
                              ...current,
                              teachingStaff: {
                                ...current.teachingStaff,
                                professionalStandard: {
                                  ...current.teachingStaff
                                    .professionalStandard,
                                  [key]: readNullableCount(
                                    event.target.value,
                                  ),
                                },
                              },
                            }),
                          );
                        }}
                        className={fieldClassName(editable)}
                      />
                    </label>
                  ))}
                </div>

                <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h5 className="text-sm font-black text-slate-900">
                      Thiết bị dạy học
                    </h5>

                    <p className="mt-1 text-xs text-slate-500">
                      Danh mục thiết bị dùng cho môn/khối lớp.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={!editable}
                    onClick={() => {
                      updateSituation(
                        documentIndex,
                        (current) => ({
                          ...current,
                          equipment: [
                            ...current.equipment,
                            createEmptyEquipment(),
                          ],
                        }),
                      );
                    }}
                    className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700 disabled:opacity-50"
                  >
                    + Thêm thiết bị
                  </button>
                </div>

                <div className="mt-3 space-y-3">
                  {situation.equipment.map((item, itemIndex) => (
                    <div
                      key={`equipment-${itemIndex}`}
                      className="grid gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-3 lg:grid-cols-[2fr_0.7fr_2fr_2fr_auto]"
                    >
                      <input
                        value={item.name}
                        maxLength={500}
                        disabled={!editable}
                        placeholder="Tên thiết bị"
                        onChange={(event) => {
                          updateSituation(
                            documentIndex,
                            (current) => ({
                              ...current,
                              equipment:
                                current.equipment.map(
                                  (candidate, index) =>
                                    index === itemIndex
                                      ? {
                                          ...candidate,
                                          name: event.target.value,
                                        }
                                      : candidate,
                                ),
                            }),
                          );
                        }}
                        className={fieldClassName(editable)}
                      />

                      <input
                        type="number"
                        min={0}
                        max={1000000}
                        value={item.quantity ?? ''}
                        disabled={!editable}
                        placeholder="Số lượng"
                        onChange={(event) => {
                          updateSituation(
                            documentIndex,
                            (current) => ({
                              ...current,
                              equipment:
                                current.equipment.map(
                                  (candidate, index) =>
                                    index === itemIndex
                                      ? {
                                          ...candidate,
                                          quantity:
                                            readNullableCount(
                                              event.target.value,
                                            ),
                                        }
                                      : candidate,
                                ),
                            }),
                          );
                        }}
                        className={fieldClassName(editable)}
                      />

                      <input
                        value={item.experimentPracticeLessons}
                        maxLength={2000}
                        disabled={!editable}
                        placeholder="Bài thí nghiệm/thực hành"
                        onChange={(event) => {
                          updateSituation(
                            documentIndex,
                            (current) => ({
                              ...current,
                              equipment:
                                current.equipment.map(
                                  (candidate, index) =>
                                    index === itemIndex
                                      ? {
                                          ...candidate,
                                          experimentPracticeLessons:
                                            event.target.value,
                                        }
                                      : candidate,
                                ),
                            }),
                          );
                        }}
                        className={fieldClassName(editable)}
                      />

                      <input
                        value={item.notes}
                        maxLength={2000}
                        disabled={!editable}
                        placeholder="Ghi chú"
                        onChange={(event) => {
                          updateSituation(
                            documentIndex,
                            (current) => ({
                              ...current,
                              equipment:
                                current.equipment.map(
                                  (candidate, index) =>
                                    index === itemIndex
                                      ? {
                                          ...candidate,
                                          notes: event.target.value,
                                        }
                                      : candidate,
                                ),
                            }),
                          );
                        }}
                        className={fieldClassName(editable)}
                      />

                      <button
                        type="button"
                        disabled={!editable}
                        onClick={() => {
                          updateSituation(
                            documentIndex,
                            (current) => ({
                              ...current,
                              equipment:
                                current.equipment.filter(
                                  (_candidate, index) =>
                                    index !== itemIndex,
                                ),
                            }),
                          );
                        }}
                        className="px-3 text-xs font-bold text-red-600 disabled:opacity-40"
                      >
                        Xóa
                      </button>
                    </div>
                  ))}

                  {situation.equipment.length === 0 && (
                    <p className="rounded-2xl border border-dashed border-slate-200 px-4 py-4 text-center text-xs text-slate-400">
                      Chưa khai báo thiết bị.
                    </p>
                  )}
                </div>

                <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h5 className="text-sm font-black text-slate-900">
                      Phòng học/phòng bộ môn
                    </h5>

                    <p className="mt-1 text-xs text-slate-500">
                      Cơ sở vật chất sử dụng cho kế hoạch dạy học.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={!editable}
                    onClick={() => {
                      updateSituation(
                        documentIndex,
                        (current) => ({
                          ...current,
                          facilities: [
                            ...current.facilities,
                            createEmptyFacility(),
                          ],
                        }),
                      );
                    }}
                    className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700 disabled:opacity-50"
                  >
                    + Thêm phòng học
                  </button>
                </div>

                <div className="mt-3 space-y-3">
                  {situation.facilities.map((item, itemIndex) => (
                    <div
                      key={`facility-${itemIndex}`}
                      className="grid gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-3 lg:grid-cols-[2fr_0.7fr_2fr_2fr_auto]"
                    >
                      <input
                        value={item.name}
                        maxLength={500}
                        disabled={!editable}
                        placeholder="Tên phòng"
                        onChange={(event) => {
                          updateSituation(
                            documentIndex,
                            (current) => ({
                              ...current,
                              facilities:
                                current.facilities.map(
                                  (candidate, index) =>
                                    index === itemIndex
                                      ? {
                                          ...candidate,
                                          name: event.target.value,
                                        }
                                      : candidate,
                                ),
                            }),
                          );
                        }}
                        className={fieldClassName(editable)}
                      />

                      <input
                        type="number"
                        min={0}
                        max={1000000}
                        value={item.quantity ?? ''}
                        disabled={!editable}
                        placeholder="Số lượng"
                        onChange={(event) => {
                          updateSituation(
                            documentIndex,
                            (current) => ({
                              ...current,
                              facilities:
                                current.facilities.map(
                                  (candidate, index) =>
                                    index === itemIndex
                                      ? {
                                          ...candidate,
                                          quantity:
                                            readNullableCount(
                                              event.target.value,
                                            ),
                                        }
                                      : candidate,
                                ),
                            }),
                          );
                        }}
                        className={fieldClassName(editable)}
                      />

                      <input
                        value={item.usageScope}
                        maxLength={2000}
                        disabled={!editable}
                        placeholder="Phạm vi sử dụng"
                        onChange={(event) => {
                          updateSituation(
                            documentIndex,
                            (current) => ({
                              ...current,
                              facilities:
                                current.facilities.map(
                                  (candidate, index) =>
                                    index === itemIndex
                                      ? {
                                          ...candidate,
                                          usageScope:
                                            event.target.value,
                                        }
                                      : candidate,
                                ),
                            }),
                          );
                        }}
                        className={fieldClassName(editable)}
                      />

                      <input
                        value={item.notes}
                        maxLength={2000}
                        disabled={!editable}
                        placeholder="Ghi chú"
                        onChange={(event) => {
                          updateSituation(
                            documentIndex,
                            (current) => ({
                              ...current,
                              facilities:
                                current.facilities.map(
                                  (candidate, index) =>
                                    index === itemIndex
                                      ? {
                                          ...candidate,
                                          notes: event.target.value,
                                        }
                                      : candidate,
                                ),
                            }),
                          );
                        }}
                        className={fieldClassName(editable)}
                      />

                      <button
                        type="button"
                        disabled={!editable}
                        onClick={() => {
                          updateSituation(
                            documentIndex,
                            (current) => ({
                              ...current,
                              facilities:
                                current.facilities.filter(
                                  (_candidate, index) =>
                                    index !== itemIndex,
                                ),
                            }),
                          );
                        }}
                        className="px-3 text-xs font-bold text-red-600 disabled:opacity-40"
                      >
                        Xóa
                      </button>
                    </div>
                  ))}

                  {situation.facilities.length === 0 && (
                    <p className="rounded-2xl border border-dashed border-slate-200 px-4 py-4 text-center text-xs text-slate-400">
                      Chưa khai báo phòng học/phòng bộ môn.
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-8">
                <h4 className="text-base font-black text-slate-950">
                  II. Kế hoạch dạy học
                </h4>

                <h5 className="mt-4 text-sm font-black text-slate-900">
                  1. Phân phối chương trình
                </h5>

                <div className="mt-3 rounded-2xl border border-indigo-100 bg-indigo-50/60 px-4 py-3">
                  {requirementSuggestionState.status === 'loading' && (
                    <p className="text-xs font-semibold text-indigo-700">
                      Đang tải gợi ý Yêu cầu cần đạt từ kho tri thức...
                    </p>
                  )}

                  {requirementSuggestionState.status === 'error' && (
                    <p
                      role="alert"
                      className="text-xs leading-5 text-red-700"
                    >
                      {requirementSuggestionState.message}
                    </p>
                  )}

                  {requirementSuggestionState.status === 'ready' && (
                    <div className="space-y-1 text-xs leading-5">
                      <p className="font-bold text-indigo-800">
                        Đã tạo gợi ý Yêu cầu cần đạt cho bản nháp đang hiển thị.
                      </p>

                      {requirementSuggestionState.snapshot.subjectGroupPlanId ===
                        plan.id &&
                      requirementSuggestionState.snapshot.planRevision ===
                        persistedPlanRevision ? (
                        <p className="text-slate-600">
                          Gợi ý đang được đối chiếu trực tiếp với bản nháp hiện tại.
                          Tổ trưởng có thể rà soát từng bài trước khi áp dụng.
                        </p>
                      ) : (
                        <p className="font-semibold text-amber-700">
                          Phụ lục I đã thay đổi nên gợi ý cần được làm mới.
                          Chưa áp dụng bất kỳ nội dung nào.
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-3 overflow-x-auto rounded-2xl border border-slate-200">
                  <table className="min-w-[900px] w-full border-collapse">
                    <thead className="bg-slate-50 text-left text-xs font-bold text-slate-500">
                      <tr>
                        <th className="w-16 border-b border-r border-slate-200 px-3 py-3 text-center">
                          STT
                        </th>
                        <th className="min-w-[260px] border-b border-r border-slate-200 px-3 py-3">
                          Bài học
                        </th>
                        <th className="w-24 border-b border-r border-slate-200 px-3 py-3">
                          Số tiết
                        </th>
                        <th className="min-w-[380px] border-b border-slate-200 px-3 py-3">
                          Yêu cầu cần đạt
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {document.distribution.map((item, itemIndex) => {
                        const reviewKey = requirementReviewKey(
                          documentIndex,
                          itemIndex,
                        );

                        const reviewState =
                          requirementReviewStates[reviewKey];

                        const reviewStatus =
                          reviewState?.status ?? 'idle';

                        const suggestionResolution =
                          requirementSuggestionState.status === 'ready'
                            ? resolveRequirementSuggestion(
                                requirementSuggestionState.snapshot,
                                persistedPlanRevision,
                                plan.id,
                                document,
                                documentIndex,
                                item,
                                itemIndex,
                              )
                            : null;

                        const taxonomyDocument =
                          requirementSuggestionState.status === 'ready'
                            ? resolveRequirementTaxonomyDocument(
                                requirementSuggestionState.snapshot,
                                persistedPlanRevision,
                                plan.id,
                                document,
                                documentIndex,
                              )
                            : null;

                        const explicitEnglishSkillTopicCodes =
                          resolveExplicitEnglishSkillTopicCodes(
                            document.subjectName,
                            item.lessonName,
                          );

                        const taxonomyTopics =
                          taxonomyDocument === null
                            ? []
                            : explicitEnglishSkillTopicCodes.length > 0
                              ? taxonomyDocument.topics.filter((topic) =>
                                  explicitEnglishSkillTopicCodes.includes(
                                    topic.topicCode,
                                  ),
                                )
                              : taxonomyDocument.topics;

                        const editingRequirements =
                          reviewState?.status === 'editing'
                            ? textToRequirements(
                                reviewState.draftText,
                              )
                            : [];

                        const canApplyEditedRequirements =
                          editingRequirements.length > 0 &&
                          !hasInvalidRequirements(
                            editingRequirements,
                          );

                        const showReviewActions =
                          reviewStatus === 'idle' ||
                          reviewStatus === 'manual';

                        return (
                          <tr key={`distribution-${itemIndex}`}>
                            <td className="border-r border-t border-slate-200 px-3 py-3 text-center text-sm font-bold text-slate-500">
                              {itemIndex + 1}
                            </td>

                            <td className="border-r border-t border-slate-200 px-3 py-3 text-sm font-semibold text-slate-800">
                              {item.lessonName}
                            </td>

                            <td className="border-r border-t border-slate-200 px-3 py-3 text-center text-sm text-slate-700">
                              {item.periods}
                            </td>

                            <td className="border-t border-slate-200 p-2">
                              <textarea
                                rows={3}
                                value={requirementsToText(
                                  item.requirements,
                                )}
                                disabled={
                                  !editable ||
                                  reviewStatus === 'editing'
                                }
                                placeholder="Mỗi yêu cầu cần đạt trên một dòng"
                                onChange={(event) => {
                                  updateDocument(
                                    documentIndex,
                                    (current) => ({
                                      ...current,
                                      distribution:
                                        current.distribution.map(
                                          (candidate, index) =>
                                            index === itemIndex
                                              ? {
                                                  ...candidate,
                                                  requirements:
                                                    textToRequirements(
                                                      event.target
                                                        .value,
                                                    ),
                                                }
                                              : candidate,
                                        ),
                                    }),
                                  );

                                  setRequirementReviewState(
                                    documentIndex,
                                    itemIndex,
                                    {
                                      status: 'manual',
                                    },
                                  );
                                }}
                                className={[
                                  fieldClassName(
                                    editable &&
                                      reviewStatus !== 'editing',
                                  ),
                                  'min-h-[84px] resize-y',
                                ].join(' ')}
                              />

                              {reviewState === undefined &&
                                item.requirements.length > 0 && (
                                  <p className="mt-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold leading-5 text-emerald-700">
                                    Đã có Yêu cầu cần đạt trong bản nháp hiện tại.
                                    Gợi ý bên dưới chỉ cần dùng khi Tổ trưởng muốn
                                    thay đổi nội dung này.
                                  </p>
                                )}

                              {suggestionResolution?.status ===
                                'STALE' && (
                                <div className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-800">
                                  Gợi ý không còn khớp chính xác với
                                  bài học đang hiển thị. Hãy nạp lại
                                  kết quả tổng hợp để tạo lại gợi ý.
                                </div>
                              )}

                              {suggestionResolution?.status ===
                                'NO_MATCH' && (
                                <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-600">
                                  <p>
                                    Kho tri thức chưa có gợi ý Yêu cầu cần đạt
                                    khớp chính xác với bài học này. Hệ thống
                                    không tự suy đoán từ tên bài.
                                  </p>

                                  {taxonomyTopics.length > 0 && (
                                    <details className="mt-2 rounded-lg border border-indigo-100 bg-white p-2">
                                      <summary className="cursor-pointer font-bold text-indigo-700">
                                        {explicitEnglishSkillTopicCodes.length > 0
                                          ? 'Chọn YCCD theo kỹ năng ghi rõ trong tên bài'
                                          : 'Chọn từ kho tri thức đúng môn/khối'}
                                      </summary>

                                      {explicitEnglishSkillTopicCodes.length > 0 && (
                                        <p className="mt-2 text-[11px] font-semibold text-indigo-700">
                                          Đã lọc theo kỹ năng xuất hiện tường minh trong tên bài;
                                          hệ thống chưa tự áp dụng YCCD.
                                        </p>
                                      )}

                                      <div className="mt-2 space-y-3">
                                        {taxonomyTopics.map((topic) => (
                                          <div
                                            key={`${reviewKey}:taxonomy:${topic.topicCode}:${topic.topicName}`}
                                            className="rounded-lg border border-slate-100 p-2"
                                          >
                                            <p className="font-bold text-slate-800">
                                              {topic.topicCode} · {topic.topicName}
                                            </p>

                                            <div className="mt-2 space-y-2">
                                              {topic.contents.map((candidate) => {
                                                const alreadyApplied =
                                                  candidate.suggestedRequirements.every(
                                                    (requirement) =>
                                                      item.requirements.includes(
                                                        requirement,
                                                      ),
                                                  );

                                                return (
                                                  <div
                                                    key={`${reviewKey}:taxonomy-card:${candidate.knowledgeCardId}`}
                                                    className="rounded-lg border border-slate-100 bg-slate-50 p-2"
                                                  >
                                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                                      <div>
                                                        <p className="font-bold text-slate-800">
                                                          {candidate.knowledgeCardId} ·{' '}
                                                          {candidate.contentName}
                                                        </p>

                                                        <ul className="mt-1 list-disc space-y-1 pl-5 text-slate-600">
                                                          {candidate.suggestedRequirements.map(
                                                            (
                                                              requirement,
                                                              requirementIndex,
                                                            ) => (
                                                              <li
                                                                key={`${reviewKey}:taxonomy-card:${candidate.knowledgeCardId}:requirement:${requirementIndex}`}
                                                              >
                                                                {requirement}
                                                              </li>
                                                            ),
                                                          )}
                                                        </ul>
                                                      </div>

                                                      <button
                                                        type="button"
                                                        disabled={!editable || alreadyApplied}
                                                        onClick={() => {
                                                          handleAppendRequirementKnowledgeCard(
                                                            documentIndex,
                                                            itemIndex,
                                                            candidate.suggestedRequirements,
                                                          );
                                                        }}
                                                        className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                                                      >
                                                        {alreadyApplied
                                                          ? 'Đã thêm'
                                                          : 'Thêm YCCD'}
                                                      </button>
                                                    </div>

                                                    <p className="mt-2 text-[11px] text-slate-500">
                                                      Nguồn: {candidate.source.title} · trang{' '}
                                                      {candidate.source.pageFrom}–
                                                      {candidate.source.pageTo}
                                                    </p>
                                                  </div>
                                                );
                                              })}
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    </details>
                                  )}
                                </div>
                              )}

                              {suggestionResolution?.status ===
                                'MATCHED' && (
                                <div className="mt-2 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3">
                                  <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div>
                                      <p className="text-xs font-black text-indigo-800">
                                        {
                                          suggestionResolution
                                            .suggestion
                                            .knowledgeCardId
                                        }{' '}
                                        ·{' '}
                                        {
                                          suggestionResolution
                                            .suggestion.topicCode
                                        }
                                      </p>

                                      <p className="mt-1 text-xs leading-5 text-slate-600">
                                        {
                                          suggestionResolution
                                            .suggestion.topicName
                                        }{' '}
                                        —{' '}
                                        {
                                          suggestionResolution
                                            .suggestion.contentName
                                        }
                                      </p>
                                    </div>

                                    {reviewStatus === 'accepted' && (
                                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                                        Đã chấp nhận
                                      </span>
                                    )}

                                    {reviewStatus === 'edited' && (
                                      <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700">
                                        Đã chỉnh sửa
                                      </span>
                                    )}

                                    {reviewStatus === 'skipped' && (
                                      <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600">
                                        Đã bỏ qua
                                      </span>
                                    )}

                                    {reviewStatus === 'manual' && (
                                      <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700">
                                        Đã thay đổi thủ công
                                      </span>
                                    )}
                                  </div>

                                  <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-5 text-slate-700">
                                    {suggestionResolution.suggestion.suggestedRequirements.map(
                                      (requirement, requirementIndex) => (
                                        <li
                                          key={`${reviewKey}:suggestion:${requirementIndex}`}
                                        >
                                          {requirement}
                                        </li>
                                      ),
                                    )}
                                  </ul>

                                  <p className="mt-2 text-[11px] leading-4 text-slate-500">
                                    Nguồn:{' '}
                                    {
                                      suggestionResolution.suggestion
                                        .source.title
                                    }{' '}
                                    · trang{' '}
                                    {
                                      suggestionResolution.suggestion
                                        .source.pageFrom
                                    }
                                    –
                                    {
                                      suggestionResolution.suggestion
                                        .source.pageTo
                                    }
                                  </p>

                                  {reviewState?.status ===
                                    'editing' ? (
                                    <div className="mt-3 rounded-xl border border-blue-200 bg-white p-3">
                                      <p className="text-xs font-bold text-blue-800">
                                        Chỉnh sửa gợi ý trước khi áp
                                        dụng vào bản nháp
                                      </p>

                                      <textarea
                                        rows={4}
                                        value={reviewState.draftText}
                                        disabled={!editable}
                                        onChange={(event) => {
                                          setRequirementReviewState(
                                            documentIndex,
                                            itemIndex,
                                            {
                                              status: 'editing',
                                              draftText:
                                                event.target.value,
                                            },
                                          );
                                        }}
                                        className={[
                                          fieldClassName(editable),
                                          'mt-2 min-h-[96px] resize-y',
                                        ].join(' ')}
                                      />

                                      <div className="mt-2 flex flex-wrap gap-2">
                                        <button
                                          type="button"
                                          disabled={
                                            !editable ||
                                            !canApplyEditedRequirements
                                          }
                                          onClick={() => {
                                            handleApplyEditedRequirementSuggestion(
                                              documentIndex,
                                              itemIndex,
                                            );
                                          }}
                                          className="rounded-lg bg-blue-700 px-3 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                          Áp dụng chỉnh sửa
                                        </button>

                                        <button
                                          type="button"
                                          disabled={!editable}
                                          onClick={() => {
                                            handleCancelRequirementSuggestionEdit(
                                              documentIndex,
                                              itemIndex,
                                            );
                                          }}
                                          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 disabled:opacity-50"
                                        >
                                          Hủy
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    showReviewActions && (
                                      <div className="mt-3 flex flex-wrap items-center gap-2">
                                        <button
                                          type="button"
                                          disabled={
                                            !editable ||
                                            item.requirements
                                              .length > 0
                                          }
                                          title={
                                            item.requirements
                                              .length > 0
                                              ? 'Yêu cầu cần đạt hiện đã có nội dung. Dùng Chỉnh sửa nếu muốn áp dụng gợi ý.'
                                              : undefined
                                          }
                                          onClick={() => {
                                            handleAcceptRequirementSuggestion(
                                              documentIndex,
                                              itemIndex,
                                            );
                                          }}
                                          className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                          Chấp nhận
                                        </button>

                                        <button
                                          type="button"
                                          disabled={!editable}
                                          onClick={() => {
                                            handleStartRequirementSuggestionEdit(
                                              documentIndex,
                                              itemIndex,
                                            );
                                          }}
                                          className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 disabled:opacity-50"
                                        >
                                          Chỉnh sửa
                                        </button>

                                        <button
                                          type="button"
                                          disabled={!editable}
                                          onClick={() => {
                                            handleSkipRequirementSuggestion(
                                              documentIndex,
                                              itemIndex,
                                            );
                                          }}
                                          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 disabled:opacity-50"
                                        >
                                          Bỏ qua
                                        </button>

                                        {item.requirements.length >
                                          0 && (
                                          <span className="text-[11px] leading-4 text-slate-500">
                                            Chấp nhận bị khóa để tránh
                                            ghi đè nội dung hiện có.
                                          </span>
                                        )}
                                      </div>
                                    )
                                  )}
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <h5 className="mt-7 text-sm font-black text-slate-900">
                  2. Chuyên đề lựa chọn
                </h5>

                {document.electiveTopics.length === 0 ? (
                  <p className="mt-3 rounded-2xl border border-dashed border-slate-200 px-4 py-4 text-center text-sm text-slate-400">
                    Không có chuyên đề lựa chọn trong nguồn.
                  </p>
                ) : (
                  <div className="mt-3 overflow-x-auto rounded-2xl border border-slate-200">
                    <table className="min-w-[900px] w-full border-collapse">
                      <thead className="bg-slate-50 text-left text-xs font-bold text-slate-500">
                        <tr>
                          <th className="w-16 border-b border-r border-slate-200 px-3 py-3 text-center">
                            STT
                          </th>
                          <th className="min-w-[260px] border-b border-r border-slate-200 px-3 py-3">
                            Chuyên đề
                          </th>
                          <th className="w-24 border-b border-r border-slate-200 px-3 py-3">
                            Số tiết
                          </th>
                          <th className="min-w-[380px] border-b border-slate-200 px-3 py-3">
                            Yêu cầu cần đạt
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {document.electiveTopics.map(
                          (item, itemIndex) => (
                            <tr key={`elective-${itemIndex}`}>
                              <td className="border-r border-t border-slate-200 px-3 py-3 text-center text-sm font-bold text-slate-500">
                                {itemIndex + 1}
                              </td>

                              <td className="border-r border-t border-slate-200 px-3 py-3 text-sm font-semibold text-slate-800">
                                {item.topicName}
                              </td>

                              <td className="border-r border-t border-slate-200 px-3 py-3 text-center text-sm text-slate-700">
                                {item.periods}
                              </td>

                              <td className="border-t border-slate-200 p-2">
                                <textarea
                                  rows={3}
                                  value={requirementsToText(
                                    item.requirements,
                                  )}
                                  disabled={!editable}
                                  placeholder="Mỗi yêu cầu cần đạt trên một dòng"
                                  onChange={(event) => {
                                    updateDocument(
                                      documentIndex,
                                      (current) => ({
                                        ...current,
                                        electiveTopics:
                                          current.electiveTopics.map(
                                            (
                                              candidate,
                                              index,
                                            ) =>
                                              index === itemIndex
                                                ? {
                                                    ...candidate,
                                                    requirements:
                                                      textToRequirements(
                                                        event.target
                                                          .value,
                                                      ),
                                                  }
                                                : candidate,
                                          ),
                                      }),
                                    );
                                  }}
                                  className={[
                                    fieldClassName(editable),
                                    'min-h-[84px] resize-y',
                                  ].join(' ')}
                                />
                              </td>
                            </tr>
                          ),
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h5 className="text-sm font-black text-slate-900">
                      3. Kiểm tra, đánh giá định kỳ
                    </h5>

                    <p className="mt-1 text-xs text-slate-500">
                      Có thể bổ sung các mốc còn thiếu trong nguồn
                      Phụ lục III.
                    </p>
                  </div>
                </div>

                <div className="mt-3 space-y-4">
                  {assessmentTypes.map((assessmentType) => {
                    const assessment =
                      document.periodicAssessments.find(
                        (candidate) =>
                          candidate.type === assessmentType,
                      );

                    if (assessment === undefined) {
                      return (
                        <div
                          key={assessmentType}
                          className="flex flex-col justify-between gap-3 rounded-2xl border border-dashed border-slate-200 px-4 py-4 sm:flex-row sm:items-center"
                        >
                          <span className="text-sm font-bold text-slate-700">
                            {assessmentLabels[assessmentType]}
                          </span>

                          <button
                            type="button"
                            disabled={!editable}
                            onClick={() => {
                              updateDocument(
                                documentIndex,
                                (current) => ({
                                  ...current,
                                  periodicAssessments: [
                                    ...current.periodicAssessments,
                                    createAssessment(
                                      assessmentType,
                                    ),
                                  ],
                                }),
                              );
                            }}
                            className="w-fit rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700 disabled:opacity-50"
                          >
                            + Bổ sung
                          </button>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={assessmentType}
                        className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <p className="text-sm font-black text-slate-900">
                            {assessmentLabels[assessmentType]}
                          </p>

                          <button
                            type="button"
                            disabled={!editable}
                            onClick={() => {
                              updateDocument(
                                documentIndex,
                                (current) => ({
                                  ...current,
                                  periodicAssessments:
                                    current.periodicAssessments.filter(
                                      (candidate) =>
                                        candidate.type !==
                                        assessmentType,
                                    ),
                                }),
                              );
                            }}
                            className="text-xs font-bold text-red-600 disabled:opacity-40"
                          >
                            Xóa
                          </button>
                        </div>

                        <div className="mt-3 grid gap-3 lg:grid-cols-3">
                          <label>
                            <span className="mb-1.5 block text-xs font-bold text-slate-600">
                              Thời lượng
                            </span>

                            <input
                              value={assessment.duration}
                              maxLength={2000}
                              disabled={!editable}
                              onChange={(event) => {
                                updateDocument(
                                  documentIndex,
                                  (current) => ({
                                    ...current,
                                    periodicAssessments:
                                      current.periodicAssessments.map(
                                        (candidate) =>
                                          candidate.type ===
                                          assessmentType
                                            ? {
                                                ...candidate,
                                                duration:
                                                  event.target.value,
                                              }
                                            : candidate,
                                      ),
                                  }),
                                );
                              }}
                              className={fieldClassName(editable)}
                            />
                          </label>

                          <label>
                            <span className="mb-1.5 block text-xs font-bold text-slate-600">
                              Thời điểm
                            </span>

                            <input
                              value={assessment.timing}
                              maxLength={2000}
                              disabled={!editable}
                              onChange={(event) => {
                                updateDocument(
                                  documentIndex,
                                  (current) => ({
                                    ...current,
                                    periodicAssessments:
                                      current.periodicAssessments.map(
                                        (candidate) =>
                                          candidate.type ===
                                          assessmentType
                                            ? {
                                                ...candidate,
                                                timing:
                                                  event.target.value,
                                              }
                                            : candidate,
                                      ),
                                  }),
                                );
                              }}
                              className={fieldClassName(editable)}
                            />
                          </label>

                          <label>
                            <span className="mb-1.5 block text-xs font-bold text-slate-600">
                              Hình thức
                            </span>

                            <input
                              value={assessment.format}
                              maxLength={2000}
                              disabled={!editable}
                              onChange={(event) => {
                                updateDocument(
                                  documentIndex,
                                  (current) => ({
                                    ...current,
                                    periodicAssessments:
                                      current.periodicAssessments.map(
                                        (candidate) =>
                                          candidate.type ===
                                          assessmentType
                                            ? {
                                                ...candidate,
                                                format:
                                                  event.target.value,
                                              }
                                            : candidate,
                                      ),
                                  }),
                                );
                              }}
                              className={fieldClassName(editable)}
                            />
                          </label>
                        </div>

                        <label className="mt-3 block">
                          <span className="mb-1.5 block text-xs font-bold text-slate-600">
                            Yêu cầu cần đạt
                          </span>

                          <textarea
                            rows={3}
                            value={requirementsToText(
                              assessment.requirements,
                            )}
                            disabled={!editable}
                            placeholder="Mỗi yêu cầu cần đạt trên một dòng"
                            onChange={(event) => {
                              updateDocument(
                                documentIndex,
                                (current) => ({
                                  ...current,
                                  periodicAssessments:
                                    current.periodicAssessments.map(
                                      (candidate) =>
                                        candidate.type ===
                                        assessmentType
                                          ? {
                                              ...candidate,
                                              requirements:
                                                textToRequirements(
                                                  event.target.value,
                                                ),
                                            }
                                          : candidate,
                                    ),
                                }),
                              );
                            }}
                            className={[
                              fieldClassName(editable),
                              'min-h-[84px] resize-y',
                            ].join(' ')}
                          />
                        </label>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h5 className="text-sm font-black text-slate-900">
                      4. Nội dung khác
                    </h5>
                  </div>

                  <button
                    type="button"
                    disabled={!editable}
                    onClick={() => {
                      updateDocument(
                        documentIndex,
                        (current) => ({
                          ...current,
                          otherContents: [
                            ...current.otherContents,
                            '',
                          ],
                        }),
                      );
                    }}
                    className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700 disabled:opacity-50"
                  >
                    + Thêm nội dung
                  </button>
                </div>

                <div className="mt-3 space-y-3">
                  {document.otherContents.map(
                    (item, itemIndex) => (
                      <div
                        key={`other-${itemIndex}`}
                        className="flex items-start gap-2"
                      >
                        <textarea
                          rows={2}
                          maxLength={2000}
                          value={item}
                          disabled={!editable}
                          onChange={(event) => {
                            updateDocument(
                              documentIndex,
                              (current) => ({
                                ...current,
                                otherContents:
                                  current.otherContents.map(
                                    (candidate, index) =>
                                      index === itemIndex
                                        ? event.target.value
                                        : candidate,
                                  ),
                              }),
                            );
                          }}
                          className={[
                            fieldClassName(editable),
                            'min-h-[72px] resize-y',
                          ].join(' ')}
                        />

                        <button
                          type="button"
                          disabled={!editable}
                          onClick={() => {
                            updateDocument(
                              documentIndex,
                              (current) => ({
                                ...current,
                                otherContents:
                                  current.otherContents.filter(
                                    (_candidate, index) =>
                                      index !== itemIndex,
                                  ),
                              }),
                            );
                          }}
                          className="mt-2 px-3 text-xs font-bold text-red-600 disabled:opacity-40"
                        >
                          Xóa
                        </button>
                      </div>
                    ),
                  )}

                  {document.otherContents.length === 0 && (
                    <p className="rounded-2xl border border-dashed border-slate-200 px-4 py-4 text-center text-xs text-slate-400">
                      Chưa có nội dung khác.
                    </p>
                  )}
                </div>
              </div>
            </article>
          );
        })}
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
          Đã lưu nội dung Phụ lục I.
        </p>
      )}

      {finalizeState.status === 'error' && (
        <p
          role="alert"
          className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {finalizeState.message}
        </p>
      )}

      {finalizeState.status === 'finalized' && (
        <p
          role="status"
          className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700"
        >
          Đã chốt Phụ lục I. Nội dung đã chuyển sang chế độ chỉ đọc.
        </p>
      )}
      {(plan.status === 'FINALIZED' || finalizeState.status === 'finalized') && (
        <p className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
          Phụ lục I đã chốt nên chỉ được xem.
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-3xl text-xs leading-5 text-slate-400">
          Gợi ý Yêu cầu cần đạt chỉ hỗ trợ Tổ trưởng rà soát.
          Chấp nhận hoặc chỉnh sửa sẽ thay nội dung Yêu cầu cần đạt trong bản nháp;
          “Bỏ qua” chỉ áp dụng cho phiên rà soát hiện tại. Chỉ nội dung thực tế
          trong Phụ lục I mới được lưu.
        </p>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={
              !editable ||
              saveState.status === 'saving' ||
              content.documents.length === 0
            }
            onClick={() => {
              void handleSave();
            }}
            className="flex h-11 items-center justify-center rounded-2xl bg-indigo-700 px-6 text-sm font-bold text-white shadow-lg shadow-indigo-700/20 transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saveState.status === 'saving'
              ? 'Đang lưu Phụ lục I...'
              : 'Lưu Phụ lục I'}
          </button>

          <button
            type="button"
            disabled={
              !editable ||
              saveState.status === 'saving' ||
              content.documents.length === 0
            }
            onClick={() => {
              void handleFinalize();
            }}
            className="flex h-11 items-center justify-center rounded-2xl bg-emerald-700 px-6 text-sm font-bold text-white shadow-lg shadow-emerald-700/20 transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {plan.status === 'FINALIZED' || finalizeState.status === 'finalized'
              ? 'Đã chốt Phụ lục I'
              : finalizeState.status === 'finalizing'
                ? 'Đang chốt Phụ lục I...'
                : 'Chốt Phụ lục I'}
          </button>
        </div>
      </div>
    </section>
  );
}