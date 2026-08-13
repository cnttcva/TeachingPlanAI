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

const tinHoc6Source = {
  title: 'Chương trình giáo dục phổ thông môn Tin học',
  legalBasis: 'Thông tư số 32/2018/TT-BGDĐT ngày 26/12/2018',
  sourceFile: '16-CT-Tin-hoc-pdf.pdf',
} as const;

export const tinHoc6RequirementKnowledgeCards:
  readonly SubjectGroupPlanPl1RequirementKnowledgeCard[] = [
  {
    id: 'TH6-A1',
    subjectName: 'Tin học',
    gradeLevel: 6,
    topicCode: 'A',
    topicName: 'Máy tính và cộng đồng',
    contentName: 'Thông tin và dữ liệu',
    aliases: [
      'thông tin và dữ liệu',
      'thông tin dữ liệu vật mang tin',
      'xử lí thông tin',
    ],
    suggestedRequirements: [
      'Phân biệt được thông tin, dữ liệu và vật mang tin; nêu được mối quan hệ giữa thông tin và dữ liệu.',
      'Nêu được vai trò, tầm quan trọng của thông tin trong đời sống.',
      'Mô tả được các bước cơ bản của xử lí thông tin và vai trò của máy tính trong thu thập, lưu trữ, xử lí, truyền thông tin.',
    ],
    source: {
      ...tinHoc6Source,
      pageFrom: 29,
      pageTo: 29,
    },
  },
  {
    id: 'TH6-A2',
    subjectName: 'Tin học',
    gradeLevel: 6,
    topicCode: 'A',
    topicName: 'Máy tính và cộng đồng',
    contentName: 'Biểu diễn thông tin và lưu trữ dữ liệu trong máy tính',
    aliases: [
      'biểu diễn thông tin',
      'lưu trữ dữ liệu',
      'bit byte kb mb gb',
    ],
    suggestedRequirements: [
      'Giải thích được thông tin có thể biểu diễn bằng hai kí hiệu 0 và 1; biết bit là đơn vị nhỏ nhất lưu trữ thông tin.',
      'Nhận biết và quy đổi gần đúng các đơn vị Byte, KB, MB, GB.',
      'Nêu được khả năng lưu trữ của một số thiết bị nhớ thông dụng.',
    ],
    source: {
      ...tinHoc6Source,
      pageFrom: 29,
      pageTo: 29,
    },
  },
  {
    id: 'TH6-B1',
    subjectName: 'Tin học',
    gradeLevel: 6,
    topicCode: 'B',
    topicName: 'Mạng máy tính và Internet',
    contentName: 'Giới thiệu về mạng máy tính và Internet',
    aliases: [
      'mạng máy tính và internet',
      'giới thiệu về mạng máy tính',
      'mạng có dây và không dây',
    ],
    suggestedRequirements: [
      'Nêu được khái niệm, lợi ích của mạng máy tính và Internet.',
      'Nhận biết được các thành phần, thiết bị cơ bản của mạng máy tính.',
      'Phân biệt được một số tình huống sử dụng mạng có dây và không dây phù hợp.',
    ],
    source: {
      ...tinHoc6Source,
      pageFrom: 29,
      pageTo: 29,
    },
  },
  {
    id: 'TH6-C1',
    subjectName: 'Tin học',
    gradeLevel: 6,
    topicCode: 'C',
    topicName: 'Tổ chức lưu trữ, tìm kiếm và trao đổi thông tin',
    contentName: 'World Wide Web, thư điện tử và công cụ tìm kiếm thông tin',
    aliases: [
      'world wide web thư điện tử và công cụ tìm kiếm thông tin',
      'tìm kiếm thông tin trên internet',
      'đánh giá thông tin trên internet',
      'tìm kiếm thông tin',
      'công cụ tìm kiếm',
      'máy tìm kiếm',
      'website và trình duyệt',
      'thư điện tử',
      'email',
    ],
    suggestedRequirements: [
      'Nhận biết được WWW, website, địa chỉ website và trình duyệt; khai thác được thông tin cơ bản trên trang web.',
      'Nêu được công dụng của máy tìm kiếm và xác định được từ khóa phù hợp với mục đích tìm kiếm.',
      'Nêu được đặc điểm cơ bản của thư điện tử và thực hiện được các thao tác sử dụng email thông dụng.',
    ],
    source: {
      ...tinHoc6Source,
      pageFrom: 30,
      pageTo: 30,
    },
  },
  {
    id: 'TH6-D1',
    subjectName: 'Tin học',
    gradeLevel: 6,
    topicCode: 'D',
    topicName: 'Đạo đức, pháp luật và văn hoá trong môi trường số',
    contentName: 'Đề phòng một số tác hại khi tham gia Internet',
    aliases: [
      'đề phòng một số tác hại khi tham gia internet',
      'chia sẻ thông tin an toàn',
      'an toàn trên internet',
      'bảo vệ thông tin cá nhân',
      'bảo vệ tài khoản',
      'lừa đảo trên mạng',
      'nội dung xấu trên mạng',
    ],
    suggestedRequirements: [
      'Nhận biết được một số nguy cơ, tác hại khi tham gia Internet và thực hiện được biện pháp phòng ngừa cơ bản.',
      'Biết bảo vệ thông tin, tài khoản cá nhân và chia sẻ thông tin an toàn, hợp pháp.',
      'Nhận diện được một số thông điệp lừa đảo hoặc có nội dung xấu trên mạng.',
    ],
    source: {
      ...tinHoc6Source,
      pageFrom: 30,
      pageTo: 30,
    },
  },
  {
    id: 'TH6-E1',
    subjectName: 'Tin học',
    gradeLevel: 6,
    topicCode: 'E',
    topicName: 'Ứng dụng tin học',
    contentName: 'Soạn thảo văn bản cơ bản',
    aliases: [
      'soạn thảo văn bản cơ bản',
      'soạn thảo văn bản',
      'định dạng văn bản',
      'trình bày văn bản',
    ],
    suggestedRequirements: [
      'Sử dụng được các công cụ định dạng, tìm kiếm và thay thế trong phần mềm soạn thảo văn bản.',
      'Trình bày được văn bản, trang văn bản và thông tin dạng bảng.',
      'Soạn thảo được văn bản phục vụ học tập và sinh hoạt hằng ngày.',
    ],
    source: {
      ...tinHoc6Source,
      pageFrom: 31,
      pageTo: 31,
    },
  },
  {
    id: 'TH6-E2',
    subjectName: 'Tin học',
    gradeLevel: 6,
    topicCode: 'E',
    topicName: 'Ứng dụng tin học',
    contentName: 'Sơ đồ tư duy và phần mềm sơ đồ tư duy',
    aliases: [
      'sơ đồ tư duy và phần mềm sơ đồ tư duy',
      'sơ đồ tư duy',
      'phần mềm sơ đồ tư duy',
    ],
    suggestedRequirements: [
      'Sắp xếp và trình bày được các ý tưởng, khái niệm dưới dạng sơ đồ tư duy.',
      'Giải thích được lợi ích của sơ đồ tư duy trong học tập và trao đổi thông tin.',
      'Sử dụng được phần mềm để tạo sơ đồ tư duy đơn giản.',
    ],
    source: {
      ...tinHoc6Source,
      pageFrom: 31,
      pageTo: 31,
    },
  },
  {
    id: 'TH6-F1',
    subjectName: 'Tin học',
    gradeLevel: 6,
    topicCode: 'F',
    topicName: 'Giải quyết vấn đề với sự trợ giúp của máy tính',
    contentName: 'Khái niệm thuật toán và biểu diễn thuật toán',
    aliases: [
      'khái niệm thuật toán và biểu diễn thuật toán',
      'thuật toán',
      'sơ đồ khối',
      'tuần tự rẽ nhánh lặp',
    ],
    suggestedRequirements: [
      'Nêu được khái niệm thuật toán và ví dụ đơn giản.',
      'Mô tả được thuật toán có cấu trúc tuần tự, rẽ nhánh, lặp bằng liệt kê hoặc sơ đồ khối.',
      'Nhận biết được chương trình máy tính là cách mô tả thuật toán để máy tính thực hiện.',
    ],
    source: {
      ...tinHoc6Source,
      pageFrom: 31,
      pageTo: 31,
    },
  },
] as const;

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
    tinHoc6RequirementKnowledgeCards,
): readonly SubjectGroupPlanPl1RequirementKnowledgeCollision[] {
  const ownersByKey = new Map<string, Set<string>>();

  for (const card of cards) {
    for (const term of getCardMatchTerms(card)) {
      const normalizedKey = normalizeKnowledgeText(term.text);

      if (normalizedKey.length === 0) {
        continue;
      }

      const existingOwners = ownersByKey.get(normalizedKey);

      if (existingOwners === undefined) {
        ownersByKey.set(normalizedKey, new Set([card.id]));
        continue;
      }

      existingOwners.add(card.id);
    }
  }

  const collisions: SubjectGroupPlanPl1RequirementKnowledgeCollision[] = [];

  for (const [normalizedKey, owners] of ownersByKey.entries()) {
    if (owners.size <= 1) {
      continue;
    }

    collisions.push({
      normalizedKey,
      cardIds: [...owners].sort(),
    });
  }

  return collisions.sort((left, right) =>
    left.normalizedKey.localeCompare(right.normalizedKey),
  );
}

export function matchSubjectGroupPlanPl1RequirementKnowledge(input: {
  readonly subjectName: string;
  readonly gradeLevel: number;
  readonly lessonName: string;
}): SubjectGroupPlanPl1RequirementKnowledgeMatch {
  const normalizedSubject = normalizeKnowledgeText(input.subjectName);

  const eligibleCards = tinHoc6RequirementKnowledgeCards.filter(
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