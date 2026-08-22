'use client';

import type { CurrentContext } from '@teaching-plan-ai/contracts';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

import type { ReactNode, SVGProps } from 'react';
import { useEffect, useState } from 'react';

import {
  AuthenticationRequestError,
  logout,
} from '@/features/authentication/authentication-client';

import {
  CurrentContextRequestError,
  fetchCurrentContext,
} from '@/features/current-context/current-context-client';

type NavigationIconName =
  'dashboard' | 'planning' | 'competency' | 'knowledge' | 'review' | 'settings';

interface NavigationItem {
  readonly label: string;
  readonly description: string;
  readonly icon: NavigationIconName;
  readonly href?: string;
  readonly requiredRole?: string;
}

type CurrentContextLoadState =
  | {
      readonly status: 'loading';
    }
  | {
      readonly status: 'ready';
      readonly value: CurrentContext;
    }
  | {
      readonly status: 'unavailable';
      readonly message: string;
    };

type LogoutState =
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

interface CurrentContextViewModel {
  readonly schoolUnitName: string;
  readonly schoolUnitDetail: string;
  readonly userDisplayName: string;
  readonly userRoleLabel: string;
  readonly userInitials: string;
}

function getInitials(displayName: string): string {
  const initials = displayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0] ?? '')
    .join('');

  return initials.toLocaleUpperCase('vi-VN') || '--';
}

function createCurrentContextViewModel(state: CurrentContextLoadState): CurrentContextViewModel {
  if (state.status === 'loading') {
    return {
      schoolUnitName: 'Đang tải thông tin đơn vị',
      schoolUnitDetail: 'Đang kết nối Current Context',
      userDisplayName: 'Đang tải người dùng',
      userRoleLabel: 'Vui lòng chờ',
      userInitials: '···',
    };
  }

  if (state.status === 'unavailable') {
    return {
      schoolUnitName: 'Chưa có ngữ cảnh hoạt động',
      schoolUnitDetail: state.message,
      userDisplayName: 'Chưa xác định người dùng',
      userRoleLabel: 'Current Context chưa sẵn sàng',
      userInitials: '--',
    };
  }

  const roleLabel =
    state.value.roles.length > 0
      ? state.value.roles.map(({ name }) => name).join(', ')
      : 'Chưa được gán vai trò';

  return {
    schoolUnitName: state.value.schoolUnit.name,
    schoolUnitDetail: `${state.value.schoolUnit.code} · Đang hoạt động`,
    userDisplayName: state.value.user.displayName,
    userRoleLabel: roleLabel,
    userInitials: getInitials(state.value.user.displayName),
  };
}

function getLogoutErrorMessage(error: unknown): string {
  if (!(error instanceof AuthenticationRequestError)) {
    return 'Không thể đăng xuất lúc này. Vui lòng thử lại.';
  }

  if (error.status === 502 || error.status === 503) {
    return 'Dịch vụ đăng xuất đang tạm thời không khả dụng. Vui lòng thử lại.';
  }

  if (error.status >= 500) {
    return 'Không thể hoàn tất đăng xuất lúc này. Vui lòng thử lại.';
  }

  return 'Không thể hoàn tất đăng xuất. Vui lòng thử lại.';
}

const navigationItems: readonly NavigationItem[] = [
  {
    label: 'Tổng quan',
    description: 'Không gian làm việc',
    icon: 'dashboard',
    href: '/',
  },
  {
    label: 'KHGD của giáo viên',
    description: 'Quản lý và cập nhật',
    icon: 'planning',
    href: '/education-plans',
  },
  {
    label: 'KHGD tổ chuyên môn',
    description: 'Kế hoạch dạy học môn học của tổ chuyên môn',
    icon: 'planning',
    href: '/subject-group-plans',
    requiredRole: 'SUBJECT_GROUP_LEADER',
  },
  {
    label: 'Năng lực số',
    description: 'Phân tích và tích hợp',
    icon: 'competency',
  },
  {
    label: 'Kho tri thức',
    description: 'Tài liệu và căn cứ',
    icon: 'knowledge',
  },
  {
    label: 'Phê duyệt và xuất bản',
    description: 'Rà soát và xuất Word',
    icon: 'review',
  },
  {
    label: 'Tài khoản',
    description: 'Bảo mật và mật khẩu',
    icon: 'settings',
    href: '/account',
  },
  {
    label: 'Quản trị hệ thống',
    description: 'Đơn vị và phân quyền',
    icon: 'settings',
    href: '/admin',
    requiredRole: 'SCHOOL_SYSTEM_ADMIN',
  },
];

function NavigationIcon({
  name,
  ...props
}: {
  readonly name: NavigationIconName;
} & SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {name === 'dashboard' && (
        <>
          <rect x="3" y="3" width="7" height="8" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="15" width="7" height="6" rx="1.5" />
        </>
      )}

      {name === 'planning' && (
        <>
          <rect x="4" y="3" width="16" height="18" rx="2" />
          <path d="M8 3v4M16 3v4M4 9h16" />
          <path d="M8 13h3M8 17h7" />
        </>
      )}

      {name === 'competency' && (
        <>
          <path d="M12 3 4.5 7v5c0 4.5 3 7.3 7.5 9 4.5-1.7 7.5-4.5 7.5-9V7L12 3Z" />
          <path d="m8.8 12 2 2 4.4-4.4" />
        </>
      )}

      {name === 'knowledge' && (
        <>
          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v17H6.5A2.5 2.5 0 0 0 4 22V5.5Z" />
          <path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H13v17h4.5A2.5 2.5 0 0 1 20 22V5.5Z" />
        </>
      )}

      {name === 'review' && (
        <>
          <path d="M7 3h10a2 2 0 0 1 2 2v16l-7-3-7 3V5a2 2 0 0 1 2-2Z" />
          <path d="m8.5 10 2 2 5-5" />
        </>
      )}

      {name === 'settings' && (
        <>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3A1.7 1.7 0 0 0 10 3V2.8h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z" />
        </>
      )}
    </svg>
  );
}

function MenuIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  );
}

function CloseIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
      {...props}
    >
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}

export function AppShell({ children }: { readonly children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [mobileNavigationOpen, setMobileNavigationOpen] = useState(false);
  const [currentContextState, setCurrentContextState] = useState<CurrentContextLoadState>({
    status: 'loading',
  });
  const [logoutState, setLogoutState] = useState<LogoutState>({
    status: 'idle',
  });

  useEffect(() => {
    const abortController = new AbortController();

    void fetchCurrentContext(abortController.signal)
      .then((currentContext) => {
        setCurrentContextState({
          status: 'ready',
          value: currentContext,
        });
      })
      .catch((error: unknown) => {
        if (abortController.signal.aborted) {
          return;
        }

        if (
          error instanceof CurrentContextRequestError &&
          error.status === 401 &&
          error.code === 'AUTHENTICATION_REQUIRED'
        ) {
          router.replace('/login');
          return;
        }

        const message =
          error instanceof CurrentContextRequestError && error.status === 404
            ? 'Chưa có ngữ cảnh người dùng hoạt động.'
            : 'Không thể tải thông tin Current Context.';

        setCurrentContextState({
          status: 'unavailable',
          message,
        });
      });

    return () => {
      abortController.abort();
    };
  }, [router]);

  async function handleLogout() {
    if (logoutState.status === 'submitting') {
      return;
    }

    setLogoutState({
      status: 'submitting',
    });

    try {
      await logout();

      setMobileNavigationOpen(false);
      router.replace('/login');
    } catch (error: unknown) {
      setLogoutState({
        status: 'error',
        message: getLogoutErrorMessage(error),
      });
    }
  }

  const currentContextView = createCurrentContextViewModel(currentContextState);

  const visibleNavigationItems = navigationItems.filter(
    (item) =>
      item.requiredRole === undefined ||
      (currentContextState.status === 'ready' &&
        currentContextState.value.roles.some((role) => role.code === item.requiredRole)),
  );

  return (
    <div className="min-h-screen bg-[var(--app-background)] text-slate-900">
      {mobileNavigationOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[2px] lg:hidden"
          aria-label="Đóng bảng điều hướng"
          onClick={() => setMobileNavigationOpen(false)}
        />
      )}

      <aside
        className={[
          'fixed inset-y-0 left-0 z-50 flex w-72 flex-col',
          'bg-[linear-gradient(180deg,var(--sidebar-primary),var(--sidebar-secondary))]',
          'text-white shadow-2xl transition-transform duration-300',
          'lg:translate-x-0',
          mobileNavigationOpen ? 'translate-x-0' : '-translate-x-full',
        ].join(' ')}
      >
        <div className="flex h-20 items-center justify-between border-b border-white/10 px-5">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
          >
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[16px] border border-white/70 bg-white text-base font-black tracking-[-0.04em] text-blue-700 shadow-[0_10px_30px_rgba(15,23,42,0.28)]">
              TP
            </span>

            <span className="min-w-0">
              <span className="block truncate text-base font-bold tracking-tight">
                Teaching Plan AI
              </span>
              <span className="block truncate text-xs text-blue-100/80">
                Kế hoạch giáo dục thông minh
              </span>
            </span>
          </Link>

          <button
            type="button"
            className="grid h-10 w-10 place-items-center rounded-xl text-blue-100 transition hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Đóng menu"
            onClick={() => setMobileNavigationOpen(false)}
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <div
          className="border-b border-white/10 px-5 py-5"
          aria-live="polite"
          aria-busy={currentContextState.status === 'loading'}
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-blue-200/70">
            Đơn vị sử dụng
          </p>
          <p
            className="mt-2 truncate text-sm font-semibold text-white"
            title={currentContextView.schoolUnitName}
          >
            {currentContextView.schoolUnitName}
          </p>
          <p
            className="mt-1 line-clamp-2 text-xs leading-5 text-blue-100/70"
            title={currentContextView.schoolUnitDetail}
          >
            {currentContextView.schoolUnitDetail}
          </p>
        </div>

        <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-5" aria-label="Điều hướng chính">
          {visibleNavigationItems.map((item) => {
            const isActive =
              item.href !== undefined &&
              (item.href === '/'
                ? pathname === '/'
                : pathname === item.href || pathname.startsWith(item.href + '/'));

            const content = (
              <>
                <span
                  className={[
                    'grid h-10 w-10 shrink-0 place-items-center rounded-xl',
                    isActive ? 'bg-white/15 text-white' : 'bg-white/[0.06] text-blue-100',
                  ].join(' ')}
                >
                  <NavigationIcon name={item.icon} className="h-5 w-5" />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{item.label}</span>
                  <span
                    className={[
                      'mt-0.5 block truncate text-[11px]',
                      isActive ? 'text-blue-100' : 'text-blue-200/60',
                    ].join(' ')}
                  >
                    {item.description}
                  </span>
                </span>

                {item.href === undefined && (
                  <span className="rounded-full border border-white/10 bg-white/[0.06] px-2 py-1 text-[9px] font-bold uppercase tracking-wide text-blue-100/70">
                    Sắp có
                  </span>
                )}
              </>
            );

            if (item.href !== undefined) {
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={[
                    'flex items-center gap-3 rounded-2xl border px-3 py-2.5 shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70',
                    isActive
                      ? 'border-white/10 bg-white/10 hover:bg-white/15'
                      : 'border-transparent hover:bg-white/[0.07]',
                  ].join(' ')}
                  onClick={() => setMobileNavigationOpen(false)}
                >
                  {content}
                </Link>
              );
            }

            return (
              <div
                key={item.label}
                aria-disabled="true"
                className="flex cursor-default items-center gap-3 rounded-2xl px-3 py-2.5 text-blue-100/80"
              >
                {content}
              </div>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-3">
            <p className="text-xs font-semibold text-white">Trạng thái hệ thống</p>
            <div className="mt-2 flex items-center gap-2 text-[11px] text-blue-100/70">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_0_4px_rgba(52,211,153,0.12)]" />
              Sẵn sàng sử dụng
            </div>
          </div>

          <button
            type="button"
            disabled={logoutState.status === 'submitting'}
            className="mt-3 flex h-11 w-full items-center justify-center rounded-xl border border-white/15 bg-white/[0.08] px-4 text-xs font-bold text-white transition hover:bg-white/[0.14] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 disabled:cursor-not-allowed disabled:opacity-60"
            onClick={() => void handleLogout()}
          >
            {logoutState.status === 'submitting' ? 'Đang đăng xuất...' : 'Đăng xuất'}
          </button>

          {logoutState.status === 'error' && (
            <p role="alert" aria-live="polite" className="mt-2 text-xs leading-5 text-red-200">
              {logoutState.message}
            </p>
          )}
        </div>
      </aside>

      <div className="min-h-screen lg:pl-72">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
          <div className="flex h-20 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:border-blue-200 hover:text-blue-700 lg:hidden"
                aria-label="Mở menu"
                onClick={() => setMobileNavigationOpen(true)}
              >
                <MenuIcon className="h-5 w-5" />
              </button>

              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900 sm:text-base">
                  Hệ thống xây dựng kế hoạch giáo dục
                </p>
                <p className="mt-0.5 hidden truncate text-xs text-slate-500 sm:block">
                  Tích hợp năng lực số phù hợp với điều kiện thực tế
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <span className="hidden rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 md:inline-flex">
                Hệ thống hoạt động
              </span>

              <div
                className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white py-1.5 pr-2 pl-1.5 shadow-sm"
                aria-live="polite"
                aria-busy={currentContextState.status === 'loading'}
              >
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-600 text-xs font-bold text-white">
                  {currentContextView.userInitials}
                </span>

                <span className="hidden min-w-0 max-w-56 pr-1 sm:block">
                  <span
                    className="block truncate text-xs font-semibold text-slate-800"
                    title={currentContextView.userDisplayName}
                  >
                    {currentContextView.userDisplayName}
                  </span>
                  <span
                    className="block truncate text-[10px] text-slate-500"
                    title={currentContextView.userRoleLabel}
                  >
                    {currentContextView.userRoleLabel}
                  </span>
                </span>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>

        <footer className="border-t border-slate-200/80 bg-white px-4 py-5 text-center text-xs text-slate-500 sm:px-6 lg:px-8">
          © {new Date().getFullYear()} Teaching Plan AI · Nền tảng hỗ trợ xây dựng kế hoạch giáo dục
        </footer>
      </div>
    </div>
  );
}
