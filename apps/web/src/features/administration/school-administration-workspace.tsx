'use client';

import type {
  SchoolAdministrationAssignableRoleCode,
  SchoolAdministrationMember,
  SchoolAdministrationWorkspace as SchoolAdministrationWorkspaceData,
} from '@teaching-plan-ai/contracts';

import type { FormEvent } from 'react';
import { useCallback, useEffect, useState } from 'react';

import {
  assignSchoolAdministrationSubjectGroup,
  createSchoolAdministrationMember,
  createSchoolAdministrationSubjectGroup,
  getSchoolAdministrationWorkspace,
  replaceSchoolAdministrationMemberRoles,
  resetSchoolAdministrationMemberPassword,
  SchoolAdministrationRequestError,
  updateSchoolAdministrationMemberIdentity,
  updateSchoolAdministrationMembershipStatus,
  updateSchoolAdministrationSubjectGroup,
} from './school-administration-client';
import { SchoolAdministrationMemberImportPanel } from './school-administration-member-import';
import { SchoolAiConfigurationPanel } from './school-ai-configuration-panel';

type WorkspaceState =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly data: SchoolAdministrationWorkspaceData }
  | { readonly status: 'error'; readonly message: string };

const assignableRoleCodeSet = new Set<string>([
  'SCHOOL_PRINCIPAL',
  'SCHOOL_VICE_PRINCIPAL',
  'SUBJECT_GROUP_LEADER',
  'TEACHER',
]);

function getErrorMessage(error: unknown): string {
  if (!(error instanceof SchoolAdministrationRequestError)) {
    return 'Không thể hoàn tất thao tác quản trị. Vui lòng thử lại.';
  }

  if (error.status === 401) {
    return 'Phiên đăng nhập không còn hợp lệ.';
  }

  if (error.status === 403) {
    return 'Tài khoản hiện không có quyền Quản trị hệ thống nhà trường.';
  }

  if (error.status >= 500) {
    return 'Dịch vụ quản trị nhà trường đang tạm thời không khả dụng.';
  }

  return error.message;
}

function readString(formData: FormData, name: string): string {
  const value = formData.get(name);

  return typeof value === 'string' ? value : '';
}

function readRoleCodes(formData: FormData): SchoolAdministrationAssignableRoleCode[] {
  const values = formData.getAll('roleCodes');
  const result: SchoolAdministrationAssignableRoleCode[] = [];

  for (const value of values) {
    if (typeof value === 'string' && assignableRoleCodeSet.has(value)) {
      result.push(value as SchoolAdministrationAssignableRoleCode);
    }
  }

  return result;
}

function hasSystemAdminRole(member: SchoolAdministrationMember): boolean {
  return member.roles.some((role) => role.code === 'SCHOOL_SYSTEM_ADMIN');
}

export function SchoolAdministrationWorkspace() {
  const [state, setState] = useState<WorkspaceState>({ status: 'loading' });
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const loadWorkspace = useCallback(async () => {
    setState({ status: 'loading' });
    setActionError(null);

    try {
      const data = await getSchoolAdministrationWorkspace();
      setState({ status: 'ready', data });
    } catch (error: unknown) {
      setState({
        status: 'error',
        message: getErrorMessage(error),
      });
    }
  }, []);
  const refreshWorkspaceSilently = useCallback(async () => {
    const data = await getSchoolAdministrationWorkspace();
    setState({ status: 'ready', data });
  }, []);

  useEffect(() => {
    let active = true;

    void getSchoolAdministrationWorkspace()
      .then((data) => {
        if (!active) {
          return;
        }

        setState({ status: 'ready', data });
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }

        setState({
          status: 'error',
          message: getErrorMessage(error),
        });
      });

    return () => {
      active = false;
    };
  }, []);

  function applyWorkspace(data: SchoolAdministrationWorkspaceData, message: string) {
    setState({ status: 'ready', data });
    setActionError(null);
    setActionMessage(message);
  }

  async function runMutation(
    action: string,
    operation: () => Promise<SchoolAdministrationWorkspaceData>,
    successMessage: string,
  ): Promise<boolean> {
    if (busyAction !== null) {
      return false;
    }

    setBusyAction(action);
    setActionError(null);
    setActionMessage(null);

    try {
      applyWorkspace(await operation(), successMessage);
      return true;
    } catch (error: unknown) {
      setActionError(getErrorMessage(error));
      return false;
    } finally {
      setBusyAction(null);
    }
  }
  function handleCreateSubjectGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);
    const name = readString(formData, 'name').trim();

    if (name.length === 0) {
      setActionError('Vui lòng nhập tên tổ chuyên môn.');
      return;
    }

    void runMutation(
      'create-subject-group',
      () => createSchoolAdministrationSubjectGroup({ name }),
      'Đã tạo tổ chuyên môn.',
    ).then(() => {
      form.reset();
    });
  }

  function handleCreateMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);
    const email = readString(formData, 'email').trim();
    const displayName = readString(formData, 'displayName').trim();
    const password = readString(formData, 'password');
    const roleCodes = readRoleCodes(formData);
    const rawSubjectGroupId = readString(formData, 'subjectGroupId');

    if (roleCodes.length === 0) {
      setActionError('Vui lòng chọn ít nhất một vai trò nghiệp vụ.');
      return;
    }

    void runMutation(
      'create-member',
      () =>
        createSchoolAdministrationMember({
          email,
          displayName,
          password,
          roleCodes,
          subjectGroupId: rawSubjectGroupId.length === 0 ? null : rawSubjectGroupId,
        }),
      'Đã tạo tài khoản và membership trong trường.',
    ).then(() => {
      form.reset();
    });
  }

  function handleUpdateMemberIdentity(
    member: SchoolAdministrationMember,
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const email = readString(formData, 'email').trim();
    const displayName = readString(formData, 'displayName').trim();

    void runMutation(
      `member-identity:${member.membershipId}`,
      () =>
        updateSchoolAdministrationMemberIdentity(member.membershipId, {
          email,
          displayName,
          expectedUserRevision: member.userRevision,
        }),
      'Đã cập nhật họ tên và email của tài khoản.',
    );
  }

  function handleResetMemberPassword(
    member: SchoolAdministrationMember,
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);
    const newPassword = readString(formData, 'newPassword');
    const confirmPassword = readString(formData, 'confirmPassword');

    if (newPassword !== confirmPassword) {
      setActionError('Xác nhận mật khẩu mới không khớp.');
      return;
    }

    void runMutation(
      `member-password:${member.membershipId}`,
      () =>
        resetSchoolAdministrationMemberPassword(member.membershipId, {
          newPassword,
          confirmPassword,
        }),
      'Đã đặt lại mật khẩu và thu hồi toàn bộ phiên đăng nhập của tài khoản.',
    ).then((succeeded) => {
      if (succeeded) {
        form.reset();
      }
    });
  }

  const data = state.status === 'ready' ? state.data : null;
  const activeSubjectGroups =
    data?.subjectGroups.filter((group) => group.status === 'ACTIVE') ?? [];

  return (
    <div className="space-y-6">
      <section className="rounded-[28px] border border-blue-100 bg-[linear-gradient(135deg,#eff6ff_0%,#ffffff_55%,#eef2ff_100%)] p-6 shadow-sm sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700">
          Không gian Quản trị hệ thống nhà trường
        </p>

        <h1 className="mt-2 text-3xl font-black tracking-[-0.035em] text-slate-950">
          Quản trị nhà trường
        </h1>

        <p className="mt-3 max-w-4xl text-sm leading-6 text-slate-600">
          Quản lý tài khoản, vai trò và tổ chuyên môn trong đúng đơn vị trường học của phiên đăng
          nhập. Hệ thống không cấp quyền Quản trị hệ thống qua màn hình này.
        </p>

        {data !== null && (
          <div className="mt-5 flex flex-wrap gap-2 text-xs font-bold">
            <span className="rounded-full border border-blue-200 bg-white px-3 py-1.5 text-blue-700">
              {data.schoolUnit.name}
            </span>
            <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-slate-600">
              Mã đơn vị: {data.schoolUnit.code}
            </span>
          </div>
        )}
      </section>

      {state.status === 'loading' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-sm text-slate-500 shadow-sm">
          Đang tải dữ liệu quản trị nhà trường...
        </div>
      )}

      {state.status === 'error' && (
        <div
          role="alert"
          className="rounded-3xl border border-red-200 bg-red-50 p-5 text-sm leading-6 text-red-700"
        >
          <p className="font-bold">Không thể mở không gian quản trị</p>
          <p className="mt-1">{state.message}</p>
        </div>
      )}

      {actionError !== null && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {actionError}
        </div>
      )}

      {actionMessage !== null && (
        <div
          role="status"
          className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700"
        >
          {actionMessage}
        </div>
      )}

      {data !== null && (
        <>
          <section className="grid gap-4 md:grid-cols-3">
            <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Tài khoản</p>
              <p className="mt-2 text-3xl font-black text-slate-950">{data.members.length}</p>
            </article>

            <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                Tổ chuyên môn
              </p>
              <p className="mt-2 text-3xl font-black text-slate-950">{data.subjectGroups.length}</p>
            </article>

            <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                Vai trò có thể gán
              </p>
              <p className="mt-2 text-3xl font-black text-slate-950">
                {data.assignableRoles.length}
              </p>
            </article>
          </section>

          <SchoolAiConfigurationPanel />

          <section className="grid gap-5 xl:grid-cols-2">
            <article className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-violet-700">
                Tổ chuyên môn
              </p>
              <h2 className="mt-2 text-xl font-black text-slate-950">Tạo và quản lý tổ</h2>

              <form className="mt-5 flex gap-2" onSubmit={handleCreateSubjectGroup}>
                <input
                  name="name"
                  maxLength={240}
                  required
                  disabled={busyAction !== null}
                  placeholder="Tên tổ chuyên môn"
                  className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                />
                <button
                  type="submit"
                  disabled={busyAction !== null}
                  className="rounded-xl bg-violet-700 px-4 text-xs font-bold text-white disabled:opacity-50"
                >
                  {busyAction === 'create-subject-group' ? 'Đang tạo...' : 'Tạo tổ'}
                </button>
              </form>

              <div className="mt-5 space-y-3">
                {data.subjectGroups.map((group) => (
                  <div
                    key={group.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4"
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div>
                        <p className="font-bold text-slate-900">{group.name}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          {group.status === 'ACTIVE' ? 'Đang hoạt động' : 'Đã lưu trữ'} · revision{' '}
                          {group.revision}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() => {
                          void runMutation(
                            `group-status:${group.id}`,
                            () =>
                              updateSchoolAdministrationSubjectGroup(group.id, {
                                expectedRevision: group.revision,
                                status: group.status === 'ACTIVE' ? 'ARCHIVED' : 'ACTIVE',
                              }),
                            group.status === 'ACTIVE'
                              ? 'Đã lưu trữ tổ chuyên môn.'
                              : 'Đã kích hoạt lại tổ chuyên môn.',
                          );
                        }}
                        className="w-fit rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-50"
                      >
                        {group.status === 'ACTIVE' ? 'Lưu trữ' : 'Kích hoạt'}
                      </button>
                    </div>

                    <form
                      key={`rename:${group.id}:${group.name}:${group.revision}`}
                      className="mt-3 flex gap-2"
                      onSubmit={(event) => {
                        event.preventDefault();
                        const name = readString(new FormData(event.currentTarget), 'name').trim();

                        void runMutation(
                          `group-name:${group.id}`,
                          () =>
                            updateSchoolAdministrationSubjectGroup(group.id, {
                              expectedRevision: group.revision,
                              name,
                            }),
                          'Đã cập nhật tên tổ chuyên môn.',
                        );
                      }}
                    >
                      <input
                        name="name"
                        defaultValue={group.name}
                        maxLength={240}
                        required
                        disabled={busyAction !== null}
                        className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-violet-500"
                      />
                      <button
                        type="submit"
                        disabled={busyAction !== null}
                        className="rounded-xl border border-violet-200 bg-white px-3 text-xs font-bold text-violet-700 disabled:opacity-50"
                      >
                        Lưu tên
                      </button>
                    </form>
                  </div>
                ))}
              </div>
            </article>

            <article className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700">
                Tài khoản mới
              </p>
              <h2 className="mt-2 text-xl font-black text-slate-950">
                Tạo người dùng trong trường
              </h2>

              <form className="mt-5 space-y-4" onSubmit={handleCreateMember}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1.5">
                    <span className="text-xs font-bold text-slate-600">Họ và tên</span>
                    <input
                      name="displayName"
                      maxLength={255}
                      required
                      disabled={busyAction !== null}
                      className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                    />
                  </label>

                  <label className="space-y-1.5">
                    <span className="text-xs font-bold text-slate-600">Email</span>
                    <input
                      name="email"
                      type="email"
                      maxLength={320}
                      required
                      disabled={busyAction !== null}
                      className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                    />
                  </label>
                </div>

                <label className="block space-y-1.5">
                  <span className="text-xs font-bold text-slate-600">Mật khẩu ban đầu</span>
                  <input
                    name="password"
                    type="password"
                    minLength={8}
                    required
                    autoComplete="new-password"
                    disabled={busyAction !== null}
                    className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  />
                </label>

                <fieldset>
                  <legend className="text-xs font-bold text-slate-600">Vai trò nghiệp vụ</legend>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {data.assignableRoles.map((role) => (
                      <label
                        key={role.id}
                        className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"
                      >
                        <input
                          type="checkbox"
                          name="roleCodes"
                          value={role.code}
                          defaultChecked={role.code === 'TEACHER'}
                          disabled={busyAction !== null}
                        />
                        {role.name}
                      </label>
                    ))}
                  </div>
                </fieldset>

                <label className="block space-y-1.5">
                  <span className="text-xs font-bold text-slate-600">Tổ chuyên môn</span>
                  <select
                    name="subjectGroupId"
                    disabled={busyAction !== null}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  >
                    <option value="">Chưa gán tổ</option>
                    {activeSubjectGroups.map((group) => (
                      <option key={group.id} value={group.id}>
                        {group.name}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="submit"
                  disabled={busyAction !== null}
                  className="h-11 rounded-xl bg-blue-700 px-5 text-sm font-bold text-white disabled:opacity-50"
                >
                  {busyAction === 'create-member' ? 'Đang tạo...' : 'Tạo tài khoản'}
                </button>
              </form>
            </article>
          </section>

          <SchoolAdministrationMemberImportPanel
            disabled={busyAction !== null}
            onImported={refreshWorkspaceSilently}
          />

          <section className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
                  Thành viên nhà trường
                </p>
                <h2 className="mt-2 text-xl font-black text-slate-950">
                  Tài khoản, vai trò và tổ chuyên môn
                </h2>
              </div>

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => {
                  void loadWorkspace();
                }}
                className="w-fit rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 disabled:opacity-50"
              >
                Làm mới
              </button>
            </div>

            <div className="mt-5 hidden grid-cols-[1.2fr_1.5fr_1.2fr_1fr_110px_90px] gap-3 px-4 text-[10px] font-bold uppercase tracking-wide text-slate-400 lg:grid">
              <span>Thành viên</span>
              <span>Email</span>
              <span>Vai trò</span>
              <span>Tổ chuyên môn</span>
              <span>Trạng thái</span>
              <span></span>
            </div>

            <div className="mt-2 space-y-2">
              {data.members.map((member) => {
                const systemAdmin = hasSystemAdminRole(member);
                const managedRoleCodes = member.roles
                  .filter((role) => assignableRoleCodeSet.has(role.code))
                  .map((role) => role.code)
                  .sort()
                  .join(',');

                return (
                  <details
                    key={member.membershipId}
                    className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm open:border-blue-200 open:shadow-md"
                  >
                    <summary className="grid cursor-pointer list-none items-center gap-3 px-4 py-3 transition hover:bg-slate-50 lg:grid-cols-[1.2fr_1.5fr_1.2fr_1fr_110px_90px]">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-950">
                          {member.displayName}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-500 lg:hidden">
                          {member.email}
                        </p>
                      </div>

                      <p className="hidden truncate text-xs text-slate-600 lg:block">
                        {member.email}
                      </p>

                      <p className="truncate text-xs font-semibold text-slate-700">
                        {member.roles.length > 0
                          ? member.roles.map((role) => role.name).join(' · ')
                          : 'Chưa gán vai trò'}
                      </p>

                      <p className="truncate text-xs text-slate-600">
                        {member.subjectGroup?.name ?? 'Chưa gán tổ'}
                      </p>

                      <span
                        className={[
                          'w-fit rounded-full px-2.5 py-1 text-[10px] font-bold',
                          member.membershipStatus === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-700'
                            : member.membershipStatus === 'SUSPENDED'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-slate-100 text-slate-600',
                        ].join(' ')}
                      >
                        {member.membershipStatus === 'ACTIVE'
                          ? 'Hoạt động'
                          : member.membershipStatus === 'SUSPENDED'
                            ? 'Tạm khóa'
                            : 'Lưu trữ'}
                      </span>

                      <span className="inline-flex items-center justify-end gap-1 text-xs font-bold text-blue-700">
                        Chi tiết
                        <span
                          aria-hidden="true"
                          className="transition-transform duration-200 group-open:rotate-180"
                        >
                          ⌄
                        </span>
                      </span>
                    </summary>

                    <div className="border-t border-slate-100 bg-slate-50/50 p-4">
                      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                        <div>
                          <h3 className="text-base font-black text-slate-950">
                            {member.displayName}
                          </h3>
                          <p className="mt-1 text-sm text-slate-600">{member.email}</p>

                          <div className="mt-3 flex flex-wrap gap-2">
                            <span
                              className={[
                                'rounded-full border px-2.5 py-1 text-[10px] font-bold',
                                member.membershipStatus === 'ACTIVE'
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                  : member.membershipStatus === 'SUSPENDED'
                                    ? 'border-amber-200 bg-amber-50 text-amber-700'
                                    : 'border-slate-300 bg-slate-100 text-slate-600',
                              ].join(' ')}
                            >
                              {member.membershipStatus === 'ACTIVE'
                                ? 'Đang hoạt động'
                                : member.membershipStatus === 'SUSPENDED'
                                  ? 'Tạm khóa'
                                  : 'Đã lưu trữ'}
                            </span>
                            {member.roles.map((role) => (
                              <span
                                key={role.id}
                                className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-blue-700"
                              >
                                {role.name}
                              </span>
                            ))}

                            {member.subjectGroup !== null && (
                              <span className="rounded-full border border-violet-200 bg-violet-50 px-2.5 py-1 text-[10px] font-bold text-violet-700">
                                {member.subjectGroup.name}
                              </span>
                            )}
                          </div>
                        </div>

                        {!systemAdmin && (
                          <div className="flex flex-wrap gap-2">
                            {member.membershipStatus === 'ENDED' ? (
                              <button
                                type="button"
                                disabled={busyAction !== null}
                                onClick={() => {
                                  void runMutation(
                                    `member-restore:${member.membershipId}`,
                                    () =>
                                      updateSchoolAdministrationMembershipStatus(
                                        member.membershipId,
                                        {
                                          status: 'ACTIVE',
                                          expectedRevision: member.membershipRevision,
                                        },
                                      ),
                                    'Đã khôi phục membership của tài khoản trong trường.',
                                  );
                                }}
                                className="w-fit rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 disabled:opacity-50"
                              >
                                Khôi phục
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  disabled={busyAction !== null}
                                  onClick={() => {
                                    void runMutation(
                                      `member-status:${member.membershipId}`,
                                      () =>
                                        updateSchoolAdministrationMembershipStatus(
                                          member.membershipId,
                                          {
                                            status:
                                              member.membershipStatus === 'ACTIVE'
                                                ? 'SUSPENDED'
                                                : 'ACTIVE',
                                            expectedRevision: member.membershipRevision,
                                          },
                                        ),
                                      member.membershipStatus === 'ACTIVE'
                                        ? 'Đã tạm khóa quyền truy cập trường và thu hồi phiên đăng nhập của tài khoản.'
                                        : 'Đã kích hoạt lại quyền truy cập trường của tài khoản.',
                                    );
                                  }}
                                  className="w-fit rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-50"
                                >
                                  {member.membershipStatus === 'ACTIVE' ? 'Tạm khóa' : 'Kích hoạt'}
                                </button>

                                <button
                                  type="button"
                                  disabled={busyAction !== null}
                                  onClick={() => {
                                    if (
                                      !window.confirm(
                                        `Lưu trữ ${member.displayName} khỏi danh sách thành viên đang sử dụng? Tài khoản không bị xóa vật lý và có thể khôi phục sau.`,
                                      )
                                    ) {
                                      return;
                                    }

                                    void runMutation(
                                      `member-archive:${member.membershipId}`,
                                      () =>
                                        updateSchoolAdministrationMembershipStatus(
                                          member.membershipId,
                                          {
                                            status: 'ENDED',
                                            expectedRevision: member.membershipRevision,
                                          },
                                        ),
                                      'Đã lưu trữ membership và thu hồi phiên đăng nhập của tài khoản.',
                                    );
                                  }}
                                  className="w-fit rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 disabled:opacity-50"
                                >
                                  Lưu trữ
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="mt-4 grid gap-3 lg:grid-cols-2">
                        <form
                          key={`identity:${member.membershipId}:${member.userRevision}`}
                          className="rounded-2xl border border-slate-200 bg-white p-4"
                          onSubmit={(event) => handleUpdateMemberIdentity(member, event)}
                        >
                          <p className="text-xs font-bold text-slate-600">Thông tin tài khoản</p>
                          <div className="mt-3 grid gap-3 sm:grid-cols-2">
                            <label className="space-y-1.5 text-xs font-semibold text-slate-600">
                              Họ và tên
                              <input
                                name="displayName"
                                defaultValue={member.displayName}
                                maxLength={255}
                                required
                                disabled={busyAction !== null}
                                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-blue-500"
                              />
                            </label>
                            <label className="space-y-1.5 text-xs font-semibold text-slate-600">
                              Email
                              <input
                                name="email"
                                type="email"
                                defaultValue={member.email}
                                maxLength={320}
                                required
                                disabled={busyAction !== null}
                                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-blue-500"
                              />
                            </label>
                          </div>
                          <button
                            type="submit"
                            disabled={busyAction !== null}
                            className="mt-3 rounded-xl bg-blue-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
                          >
                            Lưu thông tin
                          </button>
                        </form>

                        {!systemAdmin && member.membershipStatus !== 'ENDED' && (
                          <form
                            className="rounded-2xl border border-slate-200 bg-white p-4"
                            onSubmit={(event) => handleResetMemberPassword(member, event)}
                          >
                            <p className="text-xs font-bold text-slate-600">Đặt lại mật khẩu</p>
                            <div className="mt-3 grid gap-3 sm:grid-cols-2">
                              <label className="space-y-1.5 text-xs font-semibold text-slate-600">
                                Mật khẩu mới
                                <input
                                  name="newPassword"
                                  type="password"
                                  minLength={8}
                                  required
                                  autoComplete="new-password"
                                  disabled={busyAction !== null}
                                  className="h-10 w-full rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-blue-500"
                                />
                              </label>
                              <label className="space-y-1.5 text-xs font-semibold text-slate-600">
                                Xác nhận mật khẩu
                                <input
                                  name="confirmPassword"
                                  type="password"
                                  minLength={8}
                                  required
                                  autoComplete="new-password"
                                  disabled={busyAction !== null}
                                  className="h-10 w-full rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-blue-500"
                                />
                              </label>
                            </div>
                            <button
                              type="submit"
                              disabled={busyAction !== null}
                              className="mt-3 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
                            >
                              Đặt lại mật khẩu
                            </button>
                          </form>
                        )}
                      </div>
                      {systemAdmin ? (
                        <p className="mt-4 rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-xs leading-5 text-blue-700">
                          Membership Quản trị hệ thống được bảo vệ: màn hình này không thay đổi vai
                          trò hệ thống hoặc tự khóa tài khoản quản trị đang dùng.
                        </p>
                      ) : member.membershipStatus === 'ENDED' ? (
                        <p className="mt-4 rounded-2xl border border-slate-200 bg-slate-100 px-4 py-3 text-xs leading-5 text-slate-600">
                          Membership đã được lưu trữ. Hãy khôi phục trước khi thay đổi vai trò hoặc
                          tổ chuyên môn.
                        </p>
                      ) : (
                        <div className="mt-4 grid gap-3 lg:grid-cols-2">
                          <form
                            key={`roles:${member.membershipId}:${managedRoleCodes}`}
                            className="rounded-2xl border border-slate-200 bg-white p-4"
                            onSubmit={(event) => {
                              event.preventDefault();
                              const roleCodes = readRoleCodes(new FormData(event.currentTarget));

                              if (roleCodes.length === 0) {
                                setActionError(
                                  'Mỗi membership phải có ít nhất một vai trò nghiệp vụ.',
                                );
                                return;
                              }

                              void runMutation(
                                `member-roles:${member.membershipId}`,
                                () =>
                                  replaceSchoolAdministrationMemberRoles(member.membershipId, {
                                    roleCodes,
                                  }),
                                'Đã cập nhật vai trò nghiệp vụ.',
                              );
                            }}
                          >
                            <p className="text-xs font-bold text-slate-600">Vai trò nghiệp vụ</p>
                            <div className="mt-2 grid gap-2 sm:grid-cols-2">
                              {data.assignableRoles.map((role) => (
                                <label key={role.id} className="flex items-center gap-2 text-xs">
                                  <input
                                    type="checkbox"
                                    name="roleCodes"
                                    value={role.code}
                                    defaultChecked={member.roles.some(
                                      (memberRole) => memberRole.code === role.code,
                                    )}
                                    disabled={busyAction !== null}
                                  />
                                  {role.name}
                                </label>
                              ))}
                            </div>
                            <button
                              type="submit"
                              disabled={busyAction !== null}
                              className="mt-3 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
                            >
                              Lưu vai trò
                            </button>
                          </form>

                          <form
                            key={`group:${member.membershipId}:${member.subjectGroup?.id ?? 'none'}`}
                            className="rounded-2xl border border-slate-200 bg-white p-4"
                            onSubmit={(event) => {
                              event.preventDefault();
                              const subjectGroupId = readString(
                                new FormData(event.currentTarget),
                                'subjectGroupId',
                              );

                              void runMutation(
                                `member-group:${member.membershipId}`,
                                () =>
                                  assignSchoolAdministrationSubjectGroup(member.membershipId, {
                                    subjectGroupId:
                                      subjectGroupId.length === 0 ? null : subjectGroupId,
                                  }),
                                'Đã cập nhật tổ chuyên môn.',
                              );
                            }}
                          >
                            <label className="block text-xs font-bold text-slate-600">
                              Tổ chuyên môn
                              <select
                                name="subjectGroupId"
                                defaultValue={member.subjectGroup?.id ?? ''}
                                disabled={busyAction !== null}
                                className="mt-2 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs"
                              >
                                <option value="">Chưa gán tổ</option>
                                {activeSubjectGroups.map((group) => (
                                  <option key={group.id} value={group.id}>
                                    {group.name}
                                  </option>
                                ))}
                              </select>
                            </label>
                            <button
                              type="submit"
                              disabled={busyAction !== null}
                              className="mt-3 rounded-xl bg-violet-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
                            >
                              Lưu tổ chuyên môn
                            </button>
                          </form>
                        </div>
                      )}
                    </div>
                  </details>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
