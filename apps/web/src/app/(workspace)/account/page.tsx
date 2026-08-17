import type { Metadata } from 'next';

import { ChangePasswordForm } from '@/features/authentication/change-password-form';

export const metadata: Metadata = {
  title: 'Tài khoản',
  description: 'Quản lý thông tin bảo mật của tài khoản Teaching Plan AI.',
};

export default function AccountPage() {
  return <ChangePasswordForm />;
}
