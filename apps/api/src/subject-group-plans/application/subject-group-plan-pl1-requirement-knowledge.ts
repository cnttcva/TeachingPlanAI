import {
  subjectGroupPlanPl1RequirementKnowledgeCards,
  tinHoc6RequirementKnowledgeCards,
  tinHoc7RequirementKnowledgeCards,
} from './subject-group-plan-pl1-requirement-knowledge-catalog';

export {
  tinHoc6RequirementKnowledgeCards,
  tinHoc7RequirementKnowledgeCards,
};

export interface SubjectGroupPlanPl1RequirementKnowledgeSource {
  readonly title: string;
  readonly legalBasis: string;
  readonly sourceFile: string;
  readonly pageFrom: number;
  readonly pageTo: number;
}

export interface SubjectGroupPlanPl1RequirementKnowledgeCard {
  readonly id: string;
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly topicCode: string;
  readonly topicName: string;
  readonly contentName: string;
  readonly aliases: readonly string[];
  readonly suggestedRequirements: readonly string[];
  /** Stable internal references aligned one-to-one with suggestedRequirements. */
  readonly requirementRefs: readonly string[];
  readonly source: SubjectGroupPlanPl1RequirementKnowledgeSource;
}

export type SubjectGroupPlanPl1RequirementKnowledgeMatch =
  | {
      readonly status: 'MATCHED';
      readonly card: SubjectGroupPlanPl1RequirementKnowledgeCard;
      readonly matchedText: string;
      readonly matchedBy: 'CONTENT_NAME' | 'ALIAS';
    }
  | {
      readonly status: 'NO_MATCH';
    };

export interface SubjectGroupPlanPl1RequirementKnowledgeCollision {
  readonly normalizedKey: string;
  readonly cardIds: readonly string[];
}

function normalizeKnowledgeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLocaleLowerCase('vi-VN')
    .replace(/đ/gu, 'd')
    .replace(/[^a-z0-9]+/gu, ' ')
    .trim()
    .replace(/\s+/gu, ' ');
}

function normalizeLessonName(value: string): string {
  return normalizeKnowledgeText(value)
    .replace(/^bai\s+\d+\s*/u, '')
    .trim();
}

function getCardMatchTerms(
  card: SubjectGroupPlanPl1RequirementKnowledgeCard,
): readonly {
  readonly text: string;
  readonly matchedBy: 'CONTENT_NAME' | 'ALIAS';
}[] {
  return [
    {
      text: card.contentName,
      matchedBy: 'CONTENT_NAME',
    },
    ...card.aliases.map((alias) => ({
      text: alias,
      matchedBy: 'ALIAS' as const,
    })),
  ];
}

export function findSubjectGroupPlanPl1RequirementKnowledgeCollisions(
  cards: readonly SubjectGroupPlanPl1RequirementKnowledgeCard[] =
    subjectGroupPlanPl1RequirementKnowledgeCards,
): readonly SubjectGroupPlanPl1RequirementKnowledgeCollision[] {
  const ownersByScopeAndKey = new Map<
    string,
    {
      readonly normalizedKey: string;
      readonly owners: Set<string>;
    }
  >();

  for (const card of cards) {
    const normalizedSubject = normalizeKnowledgeText(card.subjectName);

    for (const term of getCardMatchTerms(card)) {
      const normalizedKey = normalizeKnowledgeText(term.text);

      if (normalizedKey.length === 0) {
        continue;
      }

      const scopeKey = `${normalizedSubject}:${card.gradeLevel}:${normalizedKey}`;
      const existing = ownersByScopeAndKey.get(scopeKey);

      if (existing === undefined) {
        ownersByScopeAndKey.set(scopeKey, {
          normalizedKey,
          owners: new Set([card.id]),
        });
        continue;
      }

      existing.owners.add(card.id);
    }
  }

  const collisions: SubjectGroupPlanPl1RequirementKnowledgeCollision[] = [];

  for (const { normalizedKey, owners } of ownersByScopeAndKey.values()) {
    if (owners.size <= 1) {
      continue;
    }

    collisions.push({
      normalizedKey,
      cardIds: [...owners].sort(),
    });
  }

  return collisions.sort((left, right) => {
    const keyComparison = left.normalizedKey.localeCompare(
      right.normalizedKey,
    );

    if (keyComparison !== 0) {
      return keyComparison;
    }

    return left.cardIds.join('|').localeCompare(right.cardIds.join('|'));
  });
}


function requireKnowledgeValue(
  value: string,
  fieldName: string,
  cardId: string,
): void {
  if (value.trim().length === 0) {
    throw new Error(
      `Invalid PL I requirement knowledge card ${cardId}: ${fieldName} must not be empty.`,
    );
  }
}

export function validateSubjectGroupPlanPl1RequirementKnowledgeCards(
  cards: readonly SubjectGroupPlanPl1RequirementKnowledgeCard[] =
    subjectGroupPlanPl1RequirementKnowledgeCards,
): void {
  const cardIds = new Set<string>();
  const requirementRefs = new Set<string>();

  for (const card of cards) {
    requireKnowledgeValue(card.id, 'id', card.id || '<empty-id>');

    if (cardIds.has(card.id)) {
      throw new Error(
        `Duplicate PL I requirement knowledge card id: ${card.id}.`,
      );
    }

    cardIds.add(card.id);

    requireKnowledgeValue(card.subjectName, 'subjectName', card.id);
    requireKnowledgeValue(card.topicCode, 'topicCode', card.id);
    requireKnowledgeValue(card.topicName, 'topicName', card.id);
    requireKnowledgeValue(card.contentName, 'contentName', card.id);

    if (
      !Number.isSafeInteger(card.gradeLevel) ||
      card.gradeLevel < 1 ||
      card.gradeLevel > 12
    ) {
      throw new Error(
        `Invalid PL I requirement knowledge card ${card.id}: gradeLevel must be an integer from 1 to 12.`,
      );
    }

    for (const alias of card.aliases) {
      requireKnowledgeValue(alias, 'alias', card.id);
    }

    if (
      card.suggestedRequirements.length < 1 ||
      card.suggestedRequirements.length > 4
    ) {
      throw new Error(
        `Invalid PL I requirement knowledge card ${card.id}: suggestedRequirements must contain from 1 to 4 items.`,
      );
    }

    for (const requirement of card.suggestedRequirements) {
      requireKnowledgeValue(requirement, 'suggestedRequirement', card.id);
    }

    if (card.requirementRefs.length !== card.suggestedRequirements.length) {
      throw new Error(
        `Invalid PL I requirement knowledge card ${card.id}: requirementRefs must align one-to-one with suggestedRequirements.`,
      );
    }

    for (const [index, requirementRef] of card.requirementRefs.entries()) {
      requireKnowledgeValue(requirementRef, 'requirementRef', card.id);

      const expectedRef = `SR-${card.id}-${String(index + 1).padStart(2, '0')}`;

      if (requirementRef !== expectedRef) {
        throw new Error(
          `Invalid PL I requirement knowledge card ${card.id}: requirementRef ${requirementRef} must equal ${expectedRef}.`,
        );
      }

      if (requirementRefs.has(requirementRef)) {
        throw new Error(`Duplicate PL I subject requirement ref: ${requirementRef}.`);
      }

      requirementRefs.add(requirementRef);
    }

    requireKnowledgeValue(card.source.title, 'source.title', card.id);
    requireKnowledgeValue(
      card.source.legalBasis,
      'source.legalBasis',
      card.id,
    );
    requireKnowledgeValue(
      card.source.sourceFile,
      'source.sourceFile',
      card.id,
    );

    if (
      !Number.isSafeInteger(card.source.pageFrom) ||
      !Number.isSafeInteger(card.source.pageTo) ||
      card.source.pageFrom < 1 ||
      card.source.pageTo < card.source.pageFrom
    ) {
      throw new Error(
        `Invalid PL I requirement knowledge card ${card.id}: source page range is invalid.`,
      );
    }
  }

  const collisions =
    findSubjectGroupPlanPl1RequirementKnowledgeCollisions(cards);

  const firstCollision = collisions[0];

  if (firstCollision !== undefined) {
    throw new Error(
      `PL I requirement knowledge match-key collision: ${firstCollision.normalizedKey} -> ${firstCollision.cardIds.join(', ')}.`,
    );
  }
}

export interface SubjectGroupPlanPl1RequirementReference {
  readonly refId: string;
  readonly cardId: string;
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly requirementText: string;
  readonly requirementIndex: number;
}

export function findSubjectGroupPlanPl1RequirementReference(
  refId: string,
): SubjectGroupPlanPl1RequirementReference | null {
  for (const card of subjectGroupPlanPl1RequirementKnowledgeCards) {
    const requirementIndex = card.requirementRefs.indexOf(refId);

    if (requirementIndex < 0) {
      continue;
    }

    const requirementText = card.suggestedRequirements[requirementIndex];

    if (requirementText === undefined) {
      return null;
    }

    return {
      refId,
      cardId: card.id,
      subjectName: card.subjectName,
      gradeLevel: card.gradeLevel,
      requirementText,
      requirementIndex,
    };
  }

  return null;
}

export function matchSubjectGroupPlanPl1RequirementKnowledge(input: {
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly lessonName: string;
}): SubjectGroupPlanPl1RequirementKnowledgeMatch {
  const normalizedSubject = normalizeKnowledgeText(input.subjectName);

  const eligibleCards = subjectGroupPlanPl1RequirementKnowledgeCards.filter(
    (card) =>
      normalizeKnowledgeText(card.subjectName) === normalizedSubject &&
      card.gradeLevel === input.gradeLevel,
  );

  if (eligibleCards.length === 0) {
    return {
      status: 'NO_MATCH',
    };
  }

  const normalizedLesson = normalizeLessonName(input.lessonName);

  if (normalizedLesson.length === 0) {
    return {
      status: 'NO_MATCH',
    };
  }

  let matched:
    | {
        readonly card: SubjectGroupPlanPl1RequirementKnowledgeCard;
        readonly matchedText: string;
        readonly matchedBy: 'CONTENT_NAME' | 'ALIAS';
      }
    | undefined;

  for (const card of eligibleCards) {
    const matchingTerm = getCardMatchTerms(card).find(
      (term) => normalizeKnowledgeText(term.text) === normalizedLesson,
    );

    if (matchingTerm === undefined) {
      continue;
    }

    if (matched !== undefined && matched.card.id !== card.id) {
      return {
        status: 'NO_MATCH',
      };
    }

    matched = {
      card,
      matchedText: matchingTerm.text,
      matchedBy: matchingTerm.matchedBy,
    };
  }

  if (matched === undefined) {
    return {
      status: 'NO_MATCH',
    };
  }

  return {
    status: 'MATCHED',
    card: matched.card,
    matchedText: matched.matchedText,
    matchedBy: matched.matchedBy,
  };
}