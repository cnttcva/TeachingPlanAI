import { redirect } from 'next/navigation';

import type { ReactNode } from 'react';

import { AppShell } from '@/components/app-shell';
import { readSessionToken } from '@/features/authentication/authentication-bff';

export default async function WorkspaceLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const sessionToken = await readSessionToken();

  if (sessionToken === null) {
    redirect('/login');
  }

  return <AppShell>{children}</AppShell>;
}
