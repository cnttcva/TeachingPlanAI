import type { Metadata } from 'next';

import { EducationPlanWorkspace } from '@/features/education-plans/education-plan-workspace';

export const metadata: Metadata = {
  title: 'Kế hoạch giáo dục',
  description: 'Tạo và quản lý Kế hoạch giáo dục cá nhân.',
};

export default function EducationPlansPage() {
  return <EducationPlanWorkspace />;
}
