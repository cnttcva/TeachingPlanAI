'use client';

import { useRouter } from 'next/navigation';

import type { FormEvent } from 'react';
import { useState } from 'react';

import { AuthenticationRequestError, login } from '@/features/authentication/authentication-client';

type LoginFormState =
  | {
      readonly status: 'idle';
    }
  | {
      readonly status: 'submitting';
    }
  | {
      readonly status: 'error';
      readonly message: string;
    };

function getLoginErrorMessage(error: unknown): string {
  if (!(error instanceof AuthenticationRequestError)) {
    return 'Không thể đăng nhập lúc này. Vui lòng thử lại.';
  }

  if (error.status === 400) {
    return 'Vui lòng kiểm tra lại email, mật khẩu và mã đơn vị.';
  }

  if (error.status === 401) {
    return 'Email, mật khẩu hoặc mã đơn vị không chính xác.';
  }

  if (error.status === 403) {
    return 'Tài khoản hiện không được phép truy cập đơn vị này.';
  }

  if (error.status === 502 || error.status === 503) {
    return 'Dịch vụ đăng nhập đang tạm thời không khả dụng. Vui lòng thử lại sau.';
  }

  return 'Không thể hoàn tất đăng nhập. Vui lòng thử lại.';
}

function readRequiredFormValue(formData: FormData, name: string): string {
  const value = formData.get(name);

  return typeof value === 'string' ? value : '';
}

export function LoginForm() {
  const router = useRouter();

  const [state, setState] = useState<LoginFormState>({
    status: 'idle',
  });

  const submitting = state.status === 'submitting';

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting) {
      return;
    }

    const form = event.currentTarget;
    const formData = new FormData(form);

    const email = readRequiredFormValue(formData, 'email');
    const password = readRequiredFormValue(formData, 'password');
    const schoolUnitCode = readRequiredFormValue(formData, 'schoolUnitCode');

    setState({
      status: 'submitting',
    });

    try {
      await login({
        email,
        password,
        schoolUnitCode,
      });

      form.reset();

      /*
       * The opaque session token is already stored by the BFF in an
       * HttpOnly cookie. Browser JavaScript never receives that token.
       */
      router.replace('/');
      router.refresh();
    } catch (error: unknown) {
      setState({
        status: 'error',
        message: getLoginErrorMessage(error),
      });
    }
  }

  return (
    <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
      <div>
        <label htmlFor="schoolUnitCode" className="mb-2 block text-sm font-bold text-slate-800">
          Mã đơn vị
        </label>

        <input
          id="schoolUnitCode"
          name="schoolUnitCode"
          type="text"
          required
          autoComplete="organization"
          autoCapitalize="characters"
          spellCheck={false}
          disabled={submitting}
          className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-50"
          placeholder="Nhập mã đơn vị"
        />
      </div>

      <div>
        <label htmlFor="email" className="mb-2 block text-sm font-bold text-slate-800">
          Email
        </label>

        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          disabled={submitting}
          className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-50"
          placeholder="Nhập email"
        />
      </div>

      <div>
        <label htmlFor="password" className="mb-2 block text-sm font-bold text-slate-800">
          Mật khẩu
        </label>

        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          disabled={submitting}
          className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-50"
          placeholder="Nhập mật khẩu"
        />
      </div>

      {state.status === 'error' && (
        <div
          role="alert"
          aria-live="polite"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700"
        >
          {state.message}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="flex h-12 w-full items-center justify-center rounded-2xl bg-blue-700 px-5 text-sm font-bold text-white shadow-lg shadow-blue-700/20 transition hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-200 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
      </button>

      <p className="text-center text-xs leading-5 text-slate-500">
        Phiên đăng nhập được bảo vệ bằng cookie HttpOnly và không được lưu trong bộ nhớ web của
        trình duyệt.
      </p>
    </form>
  );
}
