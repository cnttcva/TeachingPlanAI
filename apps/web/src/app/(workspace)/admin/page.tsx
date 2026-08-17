import type { Metadata } from 'next';

import { SchoolAdministrationWorkspace } from '@/features/administration/school-administration-workspace';

export const metadata: Metadata = {
  title: 'Quản trị nhà trường',
  description: 'Quản lý tài khoản, vai trò và tổ chuyên môn trong phạm vi nhà trường.',
};

export default function SchoolAdministrationPage() {
  return <SchoolAdministrationWorkspace />;
}