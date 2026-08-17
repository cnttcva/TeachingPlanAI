'use client';

import { useRouter } from 'next/navigation';

import type { FormEvent } from 'react';
import { useState } from 'react';

import { AuthenticationRequestError, changePassword } from './authentication-client';

type ChangePasswordState =
  | { readonly status: 'idle' }
  | { readonly status: 'submitting' }
  | { readonly status: 'error'; readonly message: string };

function readPassword(formData: FormData, name: string): string {
  const value = formData.get(name);

  return typeof value === 'string' ? value : '';
}

export function ChangePasswordForm() {
  const router = useRouter();
  const [state, setState] = useState<ChangePasswordState>({ status: 'idle' });

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    if (state.status === 'submitting') {
      return;
    }

    const formData = new FormData(event.currentTarget);
    const currentPassword = readPassword(formData, 'currentPassword');
    const newPassword = readPassword(formData, 'newPassword');
    const confirmPassword = readPassword(formData, 'confirmPassword');

    if (newPassword !== confirmPassword) {
      setState({ status: 'error', message: 'Xác nhận mật khẩu mới không khớp.' });
      return;
    }

    setState({ status: 'submitting' });

    try {
      await changePassword({ currentPassword, newPassword, confirmPassword });
      router.replace('/login');
      router.refresh();
    } catch (error: unknown) {
      if (error instanceof AuthenticationRequestError) {
        setState({ status: 'error', message: error.message });
        return;
      }

      setState({
        status: 'error',
        message: 'Không thể đổi mật khẩu. Vui lòng thử lại.',
      });
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section className="rounded-[28px] border border-blue-100 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700">Tài khoản</p>
        <h1 className="mt-2 text-3xl font-black tracking-[-0.035em] text-slate-950">
          Đổi mật khẩu
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          Sau khi đổi mật khẩu thành công, tất cả phiên đăng nhập hiện tại của tài khoản sẽ bị thu
          hồi và Thầy/Cô cần đăng nhập lại bằng mật khẩu mới.
        </p>
      </section>

      <form
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
        className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
      >
        <div className="space-y-5">
          <label className="block text-sm font-bold text-slate-800">
            Mật khẩu hiện tại
            <input
              type="password"
              name="currentPassword"
              autoComplete="current-password"
              required
              disabled={state.status === 'submitting'}
              className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-blue-500"
            />
          </label>

          <label className="block text-sm font-bold text-slate-800">
            Mật khẩu mới
            <input
              type="password"
              name="newPassword"
              autoComplete="new-password"
              required
              disabled={state.status === 'submitting'}
              className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-blue-500"
            />
            <span className="mt-1 block text-xs font-normal text-slate-500">
              Tối thiểu 8 byte UTF-8; không dùng lại mật khẩu hiện tại.
            </span>
          </label>

          <label className="block text-sm font-bold text-slate-800">
            Xác nhận mật khẩu mới
            <input
              type="password"
              name="confirmPassword"
              autoComplete="new-password"
              required
              disabled={state.status === 'submitting'}
              className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-blue-500"
            />
          </label>
        </div>

        {state.status === 'error' && (
          <p
            role="alert"
            className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {state.message}
          </p>
        )}

        <button
          type="submit"
          disabled={state.status === 'submitting'}
          className="mt-6 rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {state.status === 'submitting' ? 'Đang đổi mật khẩu...' : 'Đổi mật khẩu'}
        </button>
      </form>
    </div>
  );
}
