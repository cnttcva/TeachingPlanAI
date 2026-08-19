import {
  aiEducationIntegrationMappingRules,
  findMappedAiEducationRequirement,
  mappedAiEducationRequirements,
  validateAiEducationKnowledge,
} from './ai-education-knowledge';
import { findSubjectGroupPlanPl1RequirementReference } from '../../subject-group-plans/application/subject-group-plan-pl1-requirement-knowledge';

describe('AI Education FAST-BATCH V1 knowledge', () => {
  it('keeps the reviewed mapped canonical subset and all 44 mapping cards structurally valid', () => {
    expect(() => validateAiEducationKnowledge()).not.toThrow();
    expect(mappedAiEducationRequirements).toHaveLength(17);
    expect(aiEducationIntegrationMappingRules).toHaveLength(44);

    expect(new Set(mappedAiEducationRequirements.map((item) => item.requirementCode)).size).toBe(17);
    expect(new Set(aiEducationIntegrationMappingRules.map((item) => item.ruleId)).size).toBe(44);
  });

  it('resolves every mapping through an exact stable subject requirement ref and same-grade AI YCCD', () => {
    for (const rule of aiEducationIntegrationMappingRules) {
      const subjectRequirement = findSubjectGroupPlanPl1RequirementReference(rule.subjectRequirementRef);
      const aiRequirement = findMappedAiEducationRequirement(rule.aiRequirementCode);

      expect(subjectRequirement).not.toBeNull();
      expect(aiRequirement).not.toBeNull();
      expect(subjectRequirement?.gradeLevel).toBe(aiRequirement?.gradeLevel);
      expect(rule.requiredContext).toEqual(['TEACHER_CONFIRMED_AI_CONTEXT']);
    }
  });

  it('preserves selected official AI requirement codes and exact reviewed registry entries', () => {
    expect(findMappedAiEducationRequirement('6.A3.3')).toEqual(
      expect.objectContaining({
        gradeLevel: 6,
        componentCode: 'NLa',
        requirementCode: '6.A3.3',
      }),
    );
    expect(findMappedAiEducationRequirement('7.B3.1')).toEqual(
      expect.objectContaining({
        gradeLevel: 7,
        componentCode: 'NLb',
        requirementCode: '7.B3.1',
      }),
    );
    expect(findMappedAiEducationRequirement('8.A3.3')).toEqual(
      expect.objectContaining({
        gradeLevel: 8,
        componentCode: 'NLa',
        requirementCode: '8.A3.3',
      }),
    );
    expect(findMappedAiEducationRequirement('9.B2.3')).toEqual(
      expect.objectContaining({
        gradeLevel: 9,
        componentCode: 'NLb',
        requirementCode: '9.B2.3',
      }),
    );
  });
});
