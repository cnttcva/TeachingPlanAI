import type {
  EducationPlanStructuredContent,
  SubjectGroupPlanAggregationGroup,
  SubjectGroupPl1Document,
  SubjectGroupPlanPl1ProjectionIssue,
  SubjectGroupPlanPl1ProjectionResult,
  SubjectGroupPl1PeriodicAssessmentItem,
  SubjectGroupPl1PeriodicAssessmentType,
} from '@teaching-plan-ai/contracts';

function compareExactStrings(
  left: string,
  right: string,
): number {
  if (left < right) {
    return -1;
  }

  if (left > right) {
    return 1;
  }

  return 0;
}

function compareGroups(
  left: SubjectGroupPlanAggregationGroup,
  right: SubjectGroupPlanAggregationGroup,
): number {
  const subjectComparison = compareExactStrings(
    left.subjectName,
    right.subjectName,
  );

  if (subjectComparison !== 0) {
    return subjectComparison;
  }

  return left.gradeLevel - right.gradeLevel;
}

function normalizeAssessmentName(value: string): string {
  return value
    .normalize('NFC')
    .trim()
    .toLocaleLowerCase('vi-VN')
    .replace(/\s+/g, ' ');
}

function classifyPeriodicAssessment(
  lessonName: string,
  existingTypes: ReadonlySet<SubjectGroupPl1PeriodicAssessmentType>,
): SubjectGroupPl1PeriodicAssessmentType | null {
  const normalized = normalizeAssessmentName(lessonName);

  if (normalized === 'the midterm test') {
    // The real English PL III uses this exact title in both semesters.
    // Distribution order is chronological, so the first occurrence fills
    // MIDTERM_1 and the second fills MIDTERM_2. A third occurrence repeats
    // MIDTERM_2 and is rejected by the existing duplicate-type guard.
    return existingTypes.has('MIDTERM_1') ? 'MIDTERM_2' : 'MIDTERM_1';
  }

  if (normalized === 'the 1st term written test') {
    return 'FINAL_1';
  }

  if (normalized === 'the 2nd term written test') {
    return 'FINAL_2';
  }

  const match =
    /^(?:kiểm tra(?: đánh giá)?|đánh giá) (giữa|cuối) (?:học )?k[ỳì] (i|ii|1|2)$/u.exec(
      normalized,
    );

  if (match === null) {
    return null;
  }

  const position = match[1];
  const semesterToken = match[2];

  if (
    (position !== 'giữa' && position !== 'cuối') ||
    (semesterToken !== 'i' &&
      semesterToken !== 'ii' &&
      semesterToken !== '1' &&
      semesterToken !== '2')
  ) {
    return null;
  }

  const semester =
    semesterToken === 'i' || semesterToken === '1'
      ? 1
      : 2;

  if (position === 'giữa') {
    return semester === 1 ? 'MIDTERM_1' : 'MIDTERM_2';
  }

  return semester === 1 ? 'FINAL_1' : 'FINAL_2';
}

function periodicAssessmentOrder(
  type: SubjectGroupPl1PeriodicAssessmentType,
): number {
  switch (type) {
    case 'MIDTERM_1':
      return 0;

    case 'FINAL_1':
      return 1;

    case 'MIDTERM_2':
      return 2;

    case 'FINAL_2':
      return 3;
  }
}

function createEmptySituation(): SubjectGroupPl1Document['situation'] {
  return {
    classCount: null,
    studentCount: null,
    electiveStudentCount: null,
    teachingStaff: {
      teacherCount: null,
      collegeCount: null,
      universityCount: null,
      postgraduateCount: null,
      professionalStandard: {
        good: null,
        fair: null,
        satisfactory: null,
        unsatisfactory: null,
      },
    },
    equipment: [],
    facilities: [],
  };
}

interface ProjectCanonicalContentResult {
  readonly document: SubjectGroupPl1Document;
  readonly issues: readonly SubjectGroupPlanPl1ProjectionIssue[];
}

function projectCanonicalContent(
  group: SubjectGroupPlanAggregationGroup,
  content: EducationPlanStructuredContent,
): ProjectCanonicalContentResult {
  const issues: SubjectGroupPlanPl1ProjectionIssue[] = [];

  const periodicAssessments: SubjectGroupPl1PeriodicAssessmentItem[] = [];
  const assessmentTypes = new Set<SubjectGroupPl1PeriodicAssessmentType>();

  for (const item of content.distribution) {
    const assessmentType = classifyPeriodicAssessment(
      item.lessonName,
      assessmentTypes,
    );

    if (assessmentType === null) {
      continue;
    }

    if (assessmentTypes.has(assessmentType)) {
      issues.push({
        type: 'DUPLICATE_PERIODIC_ASSESSMENT',
        subjectName: group.subjectName,
        gradeLevel: group.gradeLevel,
        assessmentType,
      });

      continue;
    }

    assessmentTypes.add(assessmentType);

    periodicAssessments.push({
      type: assessmentType,
      duration: '',
      timing: item.timing,
      requirements: [],
      format: '',
    });
  }

  periodicAssessments.sort(
    (left, right) =>
      periodicAssessmentOrder(left.type) -
      periodicAssessmentOrder(right.type),
  );

  return {
    document: {
      subjectName: group.subjectName,
      gradeLevel: group.gradeLevel,
      situation: createEmptySituation(),
      distribution: content.distribution.map((item) => ({
        lessonName: item.lessonName,
        periods: item.periods,
        requirements: [],
      })),
      electiveTopics: content.electiveTopics.map((item) => ({
        topicName: item.topicName,
        periods: item.periods,
        requirements: [],
      })),
      periodicAssessments,
      otherContents: [],
    },
    issues,
  };
}

export function projectSubjectGroupPlanPl1(
  groups: readonly SubjectGroupPlanAggregationGroup[],
): SubjectGroupPlanPl1ProjectionResult {
  const sortedGroups = [...groups].sort(compareGroups);

  const documents: SubjectGroupPl1Document[] = [];
  const issues: SubjectGroupPlanPl1ProjectionIssue[] = [];

  for (const group of sortedGroups) {
    if (group.canonicalContent === null) {
      issues.push({
        type: 'UNRESOLVED_GROUP_CONFLICT',
        subjectName: group.subjectName,
        gradeLevel: group.gradeLevel,
      });

      continue;
    }

    const projected = projectCanonicalContent(
      group,
      group.canonicalContent,
    );

    documents.push(projected.document);
    issues.push(...projected.issues);
  }

  if (issues.length > 0) {
    return {
      structuredContent: null,
      issues,
    };
  }

  return {
    structuredContent: {
      schemaVersion: 'PL1/v1',
      documents,
    },
    issues: [],
  };
}