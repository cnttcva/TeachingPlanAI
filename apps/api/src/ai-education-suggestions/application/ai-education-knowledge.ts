import type {
  AiEducationRequirementReference,
  AiEducationRelationType,
  AiEducationMappingPriority,
} from '@teaching-plan-ai/contracts';

import { findSubjectGroupPlanPl1RequirementReference } from '../../subject-group-plans/application/subject-group-plan-pl1-requirement-knowledge';

export const aiEducationFrameworkVersion = '2422/2026' as const;
export const aiEducationSourceReference =
  'Khung nội dung giáo dục Trí tuệ nhân tạo cho học sinh phổ thông, kèm theo Quyết định số 2422/QĐ-BGDĐT ngày 18/08/2026 của Bộ Giáo dục và Đào tạo';

const componentNames = {
  NLa: 'Tư duy lấy con người làm trung tâm',
  NLb: 'Đạo đức AI',
  NLc: 'Các kĩ thuật và ứng dụng AI',
  NLd: 'Thiết kế hệ thống AI',
} as const;

export const mappedAiEducationRequirements: readonly AiEducationRequirementReference[] = [
  {
    frameworkVersion: aiEducationFrameworkVersion,
    gradeLevel: 6,
    componentCode: 'NLa',
    componentName: componentNames.NLa,
    requirementCode: '6.A1.3',
    requirementText:
      'Thực hiện được việc kiểm tra lại một kết quả do AI đưa ra (đối chiếu với sách giáo khoa, nguồn tin cậy khác hoặc hỏi thầy cô) trước khi sử dụng, thể hiện thói quen “con người quyết định cuối cùng”.',
    requirementType: 'CORE',
    sourceReference: aiEducationSourceReference,
    sourcePageFrom: 26,
    sourcePageTo: 26,
  },
  {
    frameworkVersion: aiEducationFrameworkVersion,
    gradeLevel: 6,
    componentCode: 'NLa',
    componentName: componentNames.NLa,
    requirementCode: '6.A3.1',
    requirementText:
      'Nêu được ví dụ về tình huống con người ra quyết định với sự hỗ trợ của AI (ví dụ: trong y tế, AI gợi ý chẩn đoán, bác sĩ xem xét và quyết định phương án điều trị; trong giao thông, AI đề xuất lộ trình nhanh hơn, người lái xe cân nhắc trước khi lựa chọn). Thực hành ra quyết định trong một tình huống giả định có gợi ý của AI (nêu lại gợi ý của AI, cân nhắc và đưa ra lựa chọn của bản thân kèm lí do).',
    requirementType: 'CORE',
    sourceReference: aiEducationSourceReference,
    sourcePageFrom: 26,
    sourcePageTo: 27,
  },
  {
    frameworkVersion: aiEducationFrameworkVersion,
    gradeLevel: 6,
    componentCode: 'NLa',
    componentName: componentNames.NLa,
    requirementCode: '6.A3.3',
    requirementText:
      'Giải thích được dữ liệu cá nhân (hình ảnh, giọng nói, họ tên, địa chỉ, thông tin học tập, thói quen sử dụng mạng,...) là tài sản của mỗi người; chỉ chủ sở hữu mới có quyền quyết định việc chia sẻ hoặc cho phép sử dụng dữ liệu đó.',
    requirementType: 'CORE',
    sourceReference: aiEducationSourceReference,
    sourcePageFrom: 27,
    sourcePageTo: 27,
  },
  {
    frameworkVersion: aiEducationFrameworkVersion,
    gradeLevel: 6,
    componentCode: 'NLa',
    componentName: componentNames.NLa,
    requirementCode: '6.A3.4',
    requirementText:
      'Trình bày được khái niệm quyền riêng tư ở mức đơn giản; nêu được tác hại khi dữ liệu cá nhân bị sử dụng sai mục đích và ý nghĩa của việc bảo vệ quyền riêng tư đối với sự an toàn, danh dự và tự do của con người trong môi trường số. Nhận biết được một số cách ứng phó ban đầu khi có nguy cơ mất an toàn dữ liệu cá nhân (ví dụ: dừng chia sẻ; báo cho cha mẹ, thầy cô; báo cáo trên nền tảng).',
    requirementType: 'CORE',
    sourceReference: aiEducationSourceReference,
    sourcePageFrom: 27,
    sourcePageTo: 27,
  },
  {
    frameworkVersion: aiEducationFrameworkVersion,
    gradeLevel: 6,
    componentCode: 'NLb',
    componentName: componentNames.NLb,
    requirementCode: '6.B2.1',
    requirementText:
      'Đặt được một số câu hỏi đơn giản để kiểm tra tính an toàn và minh bạch của ứng dụng AI (ví dụ: “Công cụ này có an toàn không?”, “Công cụ này có thu thập thông tin cá nhân không?”, “Có thể tắt tính năng này không?”) và áp dụng các câu hỏi đó để nhận xét đơn giản về mức độ an toàn, phù hợp của một số công cụ AI.',
    requirementType: 'CORE',
    sourceReference: aiEducationSourceReference,
    sourcePageFrom: 27,
    sourcePageTo: 27,
  },
  {
    frameworkVersion: aiEducationFrameworkVersion,
    gradeLevel: 6,
    componentCode: 'NLd',
    componentName: componentNames.NLd,
    requirementCode: '6.D1.1',
    requirementText:
      'Nêu được một số tình huống quen thuộc nên hoặc không nên sử dụng AI (ví dụ: nên dùng AI để luyện phát âm ngoại ngữ, tìm đường đi; không nên nhờ AI viết hộ bài văn, làm hộ bài tập vì làm giảm cơ hội tự rèn luyện, làm giảm khả năng tự suy nghĩ của bản thân; không nên dùng AI khi có cách giải quyết khác đơn giản và an toàn hơn).',
    requirementType: 'CORE',
    sourceReference: aiEducationSourceReference,
    sourcePageFrom: 28,
    sourcePageTo: 29,
  },
  {
    frameworkVersion: aiEducationFrameworkVersion,
    gradeLevel: 7,
    componentCode: 'NLa',
    componentName: componentNames.NLa,
    requirementCode: '7.A1.MR1',
    requirementText:
      'Thực hiện được việc kiểm chứng một thông tin do AI cung cấp bằng ít nhất một nguồn đáng tin cậy khác (sách giáo khoa, trang thông tin chính thống, ý kiến thầy cô) trước khi sử dụng.',
    requirementType: 'EXTENDED',
    sourceReference: aiEducationSourceReference,
    sourcePageFrom: 29,
    sourcePageTo: 30,
  },
  {
    frameworkVersion: aiEducationFrameworkVersion,
    gradeLevel: 7,
    componentCode: 'NLb',
    componentName: componentNames.NLb,
    requirementCode: '7.B2.2',
    requirementText:
      'Nêu được ví dụ về các hành động cụ thể góp phần xây dựng môi trường AI có đạo đức (ví dụ: báo cáo lỗi, không sử dụng ứng dụng độc hại, yêu cầu sự minh bạch).',
    requirementType: 'CORE',
    sourceReference: aiEducationSourceReference,
    sourcePageFrom: 30,
    sourcePageTo: 30,
  },
  {
    frameworkVersion: aiEducationFrameworkVersion,
    gradeLevel: 7,
    componentCode: 'NLb',
    componentName: componentNames.NLb,
    requirementCode: '7.B3.1',
    requirementText:
      'Thể hiện được thái độ và cam kết cá nhân trong việc sử dụng AI có trách nhiệm thông qua một số hình thức đơn giản (ví dụ: bài viết ngắn, hùng biện hoặc sản phẩm học tập cụ thể). Thể hiện được việc khai báo trung thực khi có sử dụng AI trong sản phẩm học tập.',
    requirementType: 'CORE',
    sourceReference: aiEducationSourceReference,
    sourcePageFrom: 30,
    sourcePageTo: 30,
  },
  {
    frameworkVersion: aiEducationFrameworkVersion,
    gradeLevel: 8,
    componentCode: 'NLa',
    componentName: componentNames.NLa,
    requirementCode: '8.A1.2',
    requirementText:
      'Nêu được những rủi ro của việc lạm dụng các công cụ AI tạo sinh, liên hệ với nguy cơ suy giảm tư duy phản biện, kĩ năng sáng tạo, sử dụng thông tin sai lệch; từ đó nêu được sự cần thiết của việc kiểm chứng nguồn thông tin khi sử dụng AI tạo sinh trong học tập.',
    requirementType: 'CORE',
    sourceReference: aiEducationSourceReference,
    sourcePageFrom: 32,
    sourcePageTo: 32,
  },
  {
    frameworkVersion: aiEducationFrameworkVersion,
    gradeLevel: 8,
    componentCode: 'NLa',
    componentName: componentNames.NLa,
    requirementCode: '8.A3.3',
    requirementText:
      'Nêu được những việc thể hiện trách nhiệm giải trình khi sử dụng AI trong học tập và tạo sản phẩm (ví dụ: cho biết sản phẩm có sử dụng AI và sử dụng ở phần nào; nói rõ công cụ AI đã dùng khi được hỏi; chịu trách nhiệm kiểm tra tính chính xác của nội dung do AI tạo ra trước khi sử dụng).',
    requirementType: 'CORE',
    sourceReference: aiEducationSourceReference,
    sourcePageFrom: 33,
    sourcePageTo: 33,
  },
  {
    frameworkVersion: aiEducationFrameworkVersion,
    gradeLevel: 8,
    componentCode: 'NLb',
    componentName: componentNames.NLb,
    requirementCode: '8.B1.1',
    requirementText:
      'Nhận diện và phân loại được một số rủi ro phổ biến khi sử dụng AI: rủi ro về dữ liệu và quyền riêng tư; rủi ro do thuật toán thiên vị hoặc đưa ra kết luận sai; rủi ro bị lừa đảo bằng nội dung giả mạo do AI tạo ra (hình ảnh, giọng nói, tin nhắn giả).',
    requirementType: 'CORE',
    sourceReference: aiEducationSourceReference,
    sourcePageFrom: 33,
    sourcePageTo: 33,
  },
  {
    frameworkVersion: aiEducationFrameworkVersion,
    gradeLevel: 8,
    componentCode: 'NLb',
    componentName: componentNames.NLb,
    requirementCode: '8.B2.1',
    requirementText:
      'Trình bày được một số việc làm, cách thức đơn giản để bảo vệ dữ liệu cá nhân, tôn trọng bản quyền và phòng tránh, giảm thiểu rủi ro khi sử dụng, phát triển AI trong các dự án học tập.',
    requirementType: 'CORE',
    sourceReference: aiEducationSourceReference,
    sourcePageFrom: 33,
    sourcePageTo: 33,
  },
  {
    frameworkVersion: aiEducationFrameworkVersion,
    gradeLevel: 9,
    componentCode: 'NLa',
    componentName: componentNames.NLa,
    requirementCode: '9.A3.4',
    requirementText:
      'Trình bày được ví dụ một số thay đổi mà AI có thể mang lại cho các ngành nghề trong tương lai, từ đó nêu được một số kĩ năng gắn với các ngành nghề cụ thể cần trang bị để làm việc hiệu quả cùng AI.',
    requirementType: 'CORE',
    sourceReference: aiEducationSourceReference,
    sourcePageFrom: 34,
    sourcePageTo: 35,
  },
  {
    frameworkVersion: aiEducationFrameworkVersion,
    gradeLevel: 9,
    componentCode: 'NLb',
    componentName: componentNames.NLb,
    requirementCode: '9.B2.1',
    requirementText:
      'Trình bày được vai trò của người dùng trong việc kiểm soát và chịu trách nhiệm đối với kết quả cuối cùng do AI tạo ra. Khai báo được việc sử dụng AI trong sản phẩm học tập của bản thân.',
    requirementType: 'CORE',
    sourceReference: aiEducationSourceReference,
    sourcePageFrom: 35,
    sourcePageTo: 35,
  },
  {
    frameworkVersion: aiEducationFrameworkVersion,
    gradeLevel: 9,
    componentCode: 'NLb',
    componentName: componentNames.NLb,
    requirementCode: '9.B2.2',
    requirementText:
      'Nêu được vai trò của cá nhân và cộng đồng trong việc giám sát, phản hồi và đề xuất giải pháp để sử dụng AI một cách an toàn, công bằng, hợp lí.',
    requirementType: 'CORE',
    sourceReference: aiEducationSourceReference,
    sourcePageFrom: 35,
    sourcePageTo: 35,
  },
  {
    frameworkVersion: aiEducationFrameworkVersion,
    gradeLevel: 9,
    componentCode: 'NLb',
    componentName: componentNames.NLb,
    requirementCode: '9.B2.3',
    requirementText:
      'Phân tích được một số dấu hiệu của nội dung giả mạo do AI tạo ra; kiểm chứng được thông tin bằng các nguồn phù hợp và đề xuất được cách ứng phó khi phát hiện nội dung có dấu hiệu giả mạo hoặc lừa đảo.',
    requirementType: 'CORE',
    sourceReference: aiEducationSourceReference,
    sourcePageFrom: 35,
    sourcePageTo: 35,
  },
] as const;

export interface AiEducationIntegrationMappingRule {
  readonly ruleId: string;
  readonly status: 'ACTIVE';
  readonly subjectRequirementRef: string;
  readonly aiRequirementCode: string;
  readonly relationType: AiEducationRelationType;
  readonly priority: AiEducationMappingPriority;
  readonly requiredContext: readonly ['TEACHER_CONFIRMED_AI_CONTEXT'];
  readonly excludedContext: readonly string[];
  readonly feasibilityConditions: readonly string[];
  readonly safetyEthicsConditions: readonly string[];
  readonly pedagogicalRationale: string;
  readonly revision: 1;
}

const rawMappings = [
  ['SR-TH6-D1-02', '6.A3.3', 'RESPONSIBLE_USE', 'PRIMARY'],
  ['SR-TH6-D1-01', '6.A3.4', 'RESPONSIBLE_USE', 'SECONDARY'],
  ['SR-TH6-D1-02', '6.B2.1', 'RESPONSIBLE_USE', 'SECONDARY'],
  ['SR-TH7-D1-03', '7.B2.2', 'RESPONSIBLE_USE', 'PRIMARY'],
  ['SR-TH7-E2-02', '7.B3.1', 'RESPONSIBLE_USE', 'SECONDARY'],
  ['SR-TH8-C1-02', '8.A1.2', 'CRITICAL_EVALUATION', 'PRIMARY'],
  ['SR-TH8-D1-01', '8.B1.1', 'CRITICAL_EVALUATION', 'PRIMARY'],
  ['SR-TH8-D1-02', '8.B2.1', 'RESPONSIBLE_USE', 'PRIMARY'],
  ['SR-TH8-E2-04', '8.A3.3', 'RESPONSIBLE_USE', 'SECONDARY'],
  ['SR-TH8-E3-02', '8.A3.3', 'RESPONSIBLE_USE', 'SECONDARY'],
  ['SR-TH9-C1-02', '9.B2.3', 'CRITICAL_EVALUATION', 'PRIMARY'],
  ['SR-TH9-D1-03', '9.B2.2', 'RESPONSIBLE_USE', 'PRIMARY'],
  ['SR-TH9-E2-03', '9.B2.1', 'RESPONSIBLE_USE', 'SECONDARY'],
  ['SR-TH9-E4-02', '9.B2.1', 'RESPONSIBLE_USE', 'SECONDARY'],
  ['SR-TH9-G1-01', '9.A3.4', 'DIRECT_APPLICATION', 'SECONDARY'],
  ['SR-NV6-W04-01', '6.D1.1', 'RESPONSIBLE_USE', 'PRIMARY'],
  ['SR-NV6-W04-02', '6.A1.3', 'CRITICAL_EVALUATION', 'SECONDARY'],
  ['SR-NV6-SL03-03', '6.A3.1', 'DIRECT_APPLICATION', 'SECONDARY'],
  ['SR-NV7-W01-03', '7.A1.MR1', 'CRITICAL_EVALUATION', 'PRIMARY'],
  ['SR-NV7-W03-01', '7.B3.1', 'RESPONSIBLE_USE', 'SECONDARY'],
  ['SR-NV7-SL01-01', '7.B3.1', 'RESPONSIBLE_USE', 'SECONDARY'],
  ['SR-NV8-R04-02', '8.A1.2', 'CRITICAL_EVALUATION', 'PRIMARY'],
  ['SR-NV8-W03-03', '8.A3.3', 'RESPONSIBLE_USE', 'SECONDARY'],
  ['SR-NV8-W05-02', '8.A3.3', 'RESPONSIBLE_USE', 'SECONDARY'],
  ['SR-NV9-R05-01', '9.B2.3', 'CRITICAL_EVALUATION', 'PRIMARY'],
  ['SR-NV9-W03-03', '9.B2.1', 'RESPONSIBLE_USE', 'SECONDARY'],
  ['SR-NV9-W05-02', '9.B2.3', 'CRITICAL_EVALUATION', 'SECONDARY'],
  ['SR-TA7-W01-01', '7.B3.1', 'RESPONSIBLE_USE', 'SECONDARY'],
  ['SR-TA8-W01-01', '8.A1.2', 'CRITICAL_EVALUATION', 'SECONDARY'],
  ['SR-TA9-W01-01', '9.B2.1', 'RESPONSIBLE_USE', 'SECONDARY'],
  ['SR-TO8-SP02-02', '8.A1.2', 'CRITICAL_EVALUATION', 'PRIMARY'],
  ['SR-TO9-SP01-02', '9.B2.3', 'CRITICAL_EVALUATION', 'PRIMARY'],
  ['SR-KHTN7-M01-03', '7.A1.MR1', 'CRITICAL_EVALUATION', 'SECONDARY'],
  ['SR-KHTN9-M01-02', '9.B2.3', 'CRITICAL_EVALUATION', 'PRIMARY'],
  ['SR-GDCD9-KT01-03', '9.B2.3', 'CRITICAL_EVALUATION', 'PRIMARY'],
  ['SR-LSDL7-DL02-04', '7.A1.MR1', 'CRITICAL_EVALUATION', 'SECONDARY'],
  ['SR-CN9-HN01-02', '9.A3.4', 'DIRECT_APPLICATION', 'PRIMARY'],
  ['SR-NT9-MT-HN01-01', '9.A3.4', 'DIRECT_APPLICATION', 'PRIMARY'],
  ['SR-GDDP7-DL-VH01-02', '7.A1.MR1', 'CRITICAL_EVALUATION', 'SECONDARY'],
  ['SR-GDDP9-DL-DK02-01', '9.B2.3', 'CRITICAL_EVALUATION', 'PRIMARY'],
  ['SR-GDDP9-DL-DK02-02', '9.B2.1', 'RESPONSIBLE_USE', 'SECONDARY'],
  ['SR-GDDP9-PY-DK01-02', '9.B2.1', 'RESPONSIBLE_USE', 'SECONDARY'],
  ['SR-HDTN9-HN-TN01-03', '9.A3.4', 'DIRECT_APPLICATION', 'PRIMARY'],
  ['SR-HDTN9-XH-CD01-03', '9.B2.1', 'RESPONSIBLE_USE', 'SECONDARY'],
] as const satisfies readonly (readonly [string, string, AiEducationRelationType, AiEducationMappingPriority])[];

export const aiEducationIntegrationMappingRules: readonly AiEducationIntegrationMappingRule[] =
  rawMappings.map(([subjectRequirementRef, aiRequirementCode, relationType, priority], index) => ({
    ruleId: `AI-MAP-${String(index + 1).padStart(3, '0')}`,
    status: 'ACTIVE' as const,
    subjectRequirementRef,
    aiRequirementCode,
    relationType,
    priority,
    requiredContext: ['TEACHER_CONFIRMED_AI_CONTEXT'] as const,
    excludedContext: [
      'Không có hoạt động/sản phẩm thực sự liên quan đến AI.',
      'Chỉ thêm AI để trang trí hoặc đủ chỉ tiêu tích hợp.',
      'Hoạt động làm thay đổi hoặc nâng thêm yêu cầu cần đạt của môn học.',
    ],
    feasibilityConditions: [
      'Hoạt động phải thực hiện được trong điều kiện thực tế của lớp/trường.',
      'Cho phép minh hoạ do giáo viên chuẩn bị hoặc phương án ngoại tuyến khi thiếu thiết bị/Internet.',
    ],
    safetyEthicsConditions: [
      'Không yêu cầu học sinh cung cấp dữ liệu cá nhân cho công cụ AI.',
      'Không mặc định yêu cầu tài khoản cá nhân, dịch vụ trả phí hoặc nền tảng cụ thể.',
      'Giáo viên giữ quyền kiểm soát hoạt động và học sinh chịu trách nhiệm với sản phẩm cuối cùng.',
    ],
    pedagogicalRationale:
      'Yêu cầu cần đạt của môn học tạo ngữ cảnh tự nhiên để củng cố năng lực AI đã hình thành, không thay đổi yêu cầu cần đạt của môn học.',
    revision: 1 as const,
  }));

const activityByRequirementCode: Readonly<Record<string, string>> = {
  '6.A1.3': 'Đối chiếu một kết quả do AI cung cấp với nguồn đáng tin cậy hoặc ý kiến giáo viên trước khi sử dụng.',
  '6.A3.1': 'Xem một gợi ý AI trong tình huống giả định, cân nhắc rồi tự đưa ra quyết định kèm lí do.',
  '6.A3.3': 'Phân loại dữ liệu nào không nên cung cấp cho công cụ AI và giải thích lựa chọn.',
  '6.A3.4': 'Xử lí tình huống giả định về dữ liệu cá nhân bị sử dụng sai mục đích và chọn cách ứng phó an toàn.',
  '6.B2.1': 'Dùng một bảng câu hỏi ngắn để xem xét tính an toàn, minh bạch của công cụ AI trước khi sử dụng.',
  '6.D1.1': 'So sánh cách thực hiện nhiệm vụ có AI và không AI, rồi lựa chọn cách phù hợp và giải thích.',
  '7.A1.MR1': 'Kiểm chứng một thông tin do AI cung cấp bằng ít nhất một nguồn đáng tin cậy khác trước khi sử dụng.',
  '7.B2.2': 'Xử lí tình huống về một ứng dụng AI có dấu hiệu không an toàn hoặc thiếu minh bạch và chọn hành động phù hợp.',
  '7.B3.1': 'Ghi rõ phần AI hỗ trợ trong sản phẩm và phần học sinh tự thực hiện.',
  '8.A1.2': 'So sánh nội dung AI với nguồn khác, chỉ ra nguy cơ sai lệch hoặc lạm dụng trước khi sử dụng.',
  '8.A3.3': 'Bổ sung ghi chú công cụ, phần AI hỗ trợ và cách kiểm chứng vào sản phẩm học tập.',
  '8.B1.1': 'Phân loại rủi ro trong tình huống dùng AI theo dữ liệu/quyền riêng tư, thiên vị/sai lệch hoặc giả mạo.',
  '8.B2.1': 'Lập bảng kiểm ngắn về bảo vệ dữ liệu, bản quyền và giảm thiểu rủi ro khi dùng AI.',
  '9.A3.4': 'Phân tích một nghề liên quan nội dung bài học: AI có thể thay đổi công việc gì và cần thêm kĩ năng nào.',
  '9.B2.1': 'Khai báo việc dùng AI trong sản phẩm, kiểm soát kết quả và chịu trách nhiệm với phần hoàn thiện cuối cùng.',
  '9.B2.2': 'Đề xuất phản hồi hoặc giải pháp để sử dụng AI an toàn, công bằng và hợp lí trong tình huống đã học.',
  '9.B2.3': 'Nhận diện dấu hiệu nội dung giả mạo, kiểm chứng bằng nguồn phù hợp và đề xuất cách ứng phó.',
};

const evidenceByRequirementCode: Readonly<Record<string, string>> = {
  '6.A1.3': 'Bảng đối chiếu kết quả AI với nguồn kiểm chứng.',
  '6.A3.1': 'Phiếu quyết định và phần giải thích của học sinh.',
  '6.A3.3': 'Phiếu phân loại dữ liệu được/không được chia sẻ.',
  '6.A3.4': 'Phiếu xử lí tình huống quyền riêng tư.',
  '6.B2.1': 'Bảng kiểm an toàn công cụ AI.',
  '6.D1.1': 'Phiếu lựa chọn có/không dùng AI và lí do.',
  '7.A1.MR1': 'Bảng kiểm chứng thông tin bằng nguồn đáng tin cậy.',
  '7.B2.2': 'Phiếu xử lí tình huống và hành động đề xuất.',
  '7.B3.1': 'Ghi chú khai báo phạm vi AI hỗ trợ trong sản phẩm.',
  '8.A1.2': 'Bảng so sánh nguồn và nhận xét rủi ro.',
  '8.A3.3': 'Ghi chú trách nhiệm giải trình kèm sản phẩm.',
  '8.B1.1': 'Bảng phân loại rủi ro AI.',
  '8.B2.1': 'Bảng kiểm dữ liệu, bản quyền và an toàn.',
  '9.A3.4': 'Bảng phân tích thay đổi nghề nghiệp và kĩ năng.',
  '9.B2.1': 'Bản khai báo sử dụng AI và phần tự kiểm chứng.',
  '9.B2.2': 'Phiếu phản hồi/giải pháp sử dụng AI có trách nhiệm.',
  '9.B2.3': 'Bảng kiểm chứng nội dung nghi giả mạo và phương án ứng phó.',
};

export function findMappedAiEducationRequirement(
  requirementCode: string,
): AiEducationRequirementReference | null {
  return mappedAiEducationRequirements.find((item) => item.requirementCode === requirementCode) ?? null;
}

export function getAiEducationActivityPattern(requirementCode: string): string {
  const value = activityByRequirementCode[requirementCode];
  if (value === undefined) {
    throw new Error(`Missing AI Education activity pattern for ${requirementCode}.`);
  }
  return value;
}

export function getAiEducationEvidencePattern(requirementCode: string): string {
  const value = evidenceByRequirementCode[requirementCode];
  if (value === undefined) {
    throw new Error(`Missing AI Education evidence pattern for ${requirementCode}.`);
  }
  return value;
}

export function validateAiEducationKnowledge(): void {
  if (mappedAiEducationRequirements.length !== 17) {
    throw new Error('AI Education mapped requirement registry must contain exactly 17 requirements.');
  }

  const aiCodes = new Set<string>();
  for (const requirement of mappedAiEducationRequirements) {
    if (aiCodes.has(requirement.requirementCode)) {
      throw new Error(`Duplicate AI Education requirement code: ${requirement.requirementCode}.`);
    }
    aiCodes.add(requirement.requirementCode);
  }

  if (aiEducationIntegrationMappingRules.length !== 44) {
    throw new Error('AI Education FAST-BATCH V1 must contain exactly 44 mapping rules.');
  }

  const ruleIds = new Set<string>();
  for (const rule of aiEducationIntegrationMappingRules) {
    if (ruleIds.has(rule.ruleId)) {
      throw new Error(`Duplicate AI Education mapping rule id: ${rule.ruleId}.`);
    }
    ruleIds.add(rule.ruleId);

    const subjectRequirement = findSubjectGroupPlanPl1RequirementReference(rule.subjectRequirementRef);
    const aiRequirement = findMappedAiEducationRequirement(rule.aiRequirementCode);

    if (subjectRequirement === null) {
      throw new Error(`Orphan subject requirement ref: ${rule.subjectRequirementRef}.`);
    }
    if (aiRequirement === null) {
      throw new Error(`Orphan AI requirement code: ${rule.aiRequirementCode}.`);
    }
    if (subjectRequirement.gradeLevel !== aiRequirement.gradeLevel) {
      throw new Error(`Grade mismatch in AI Education mapping rule ${rule.ruleId}.`);
    }

    getAiEducationActivityPattern(rule.aiRequirementCode);
    getAiEducationEvidencePattern(rule.aiRequirementCode);
  }
}
