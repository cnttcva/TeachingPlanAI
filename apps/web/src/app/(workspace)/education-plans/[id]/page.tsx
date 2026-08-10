import type { Metadata } from 'next';

import { EducationPlanDetailWorkspace } from '@/features/education-plans/education-plan-detail-workspace';

export const metadata: Metadata = {
  title: 'Nội dung Kế hoạch giáo dục',
  description: 'Nhập và cập nhật nội dung Kế hoạch giáo dục.',
};

interface EducationPlanDetailPageProps {
  readonly params: Promise<{
    readonly id: string;
  }>;
}

export default async function EducationPlanDetailPage({ params }: EducationPlanDetailPageProps) {
  const { id } = await params;

  return <EducationPlanDetailWorkspace planId={id} />;
}
