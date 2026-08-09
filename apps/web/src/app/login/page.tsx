import type { Metadata } from 'next';

import { LoginForm } from '@/features/authentication/login-form';

export const metadata: Metadata = {
  title: 'Đăng nhập',
  description: 'Đăng nhập vào Teaching Plan AI.',
};

export default function LoginPage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[linear-gradient(135deg,#eff6ff_0%,#ffffff_48%,#eef2ff_100%)] px-4 py-10 sm:px-6">
      <div
        aria-hidden="true"
        className="absolute -top-32 -right-24 h-96 w-96 rounded-full bg-blue-200/35 blur-3xl"
      />

      <div
        aria-hidden="true"
        className="absolute -bottom-36 -left-24 h-96 w-96 rounded-full bg-indigo-200/25 blur-3xl"
      />

      <section className="relative w-full max-w-md rounded-[30px] border border-white/80 bg-white/90 p-6 shadow-[0_28px_90px_rgba(30,64,175,0.14)] backdrop-blur sm:p-8">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-blue-700 text-sm font-black tracking-tight text-white shadow-lg shadow-blue-700/25">
            TP
          </span>

          <div>
            <p className="text-base font-black tracking-tight text-slate-950">Teaching Plan AI</p>
            <p className="mt-0.5 text-xs text-slate-500">Kế hoạch giáo dục thông minh</p>
          </div>
        </div>

        <div className="mt-8">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700">
            Xác thực người dùng
          </p>

          <h1 className="mt-2 text-3xl font-black tracking-[-0.035em] text-slate-950">Đăng nhập</h1>

          <p className="mt-3 text-sm leading-6 text-slate-500">
            Sử dụng tài khoản và mã đơn vị được cấp để truy cập không gian làm việc của nhà trường.
          </p>
        </div>

        <LoginForm />
      </section>
    </main>
  );
}
