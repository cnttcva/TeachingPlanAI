'use client';

import type {
  SchoolAiConfiguration,
  SchoolAiConfigurationStatus,
  UpdateSchoolAiConfigurationRequest,
} from '@teaching-plan-ai/contracts';
import type { FormEvent } from 'react';
import { useCallback, useEffect, useState } from 'react';

import {
  getSchoolAiConfiguration,
  SchoolAiConfigurationRequestError,
  updateSchoolAiConfiguration,
} from './school-ai-configuration-client';

const defaultModel = 'gemini-3.6-flash';

type ConfigurationState =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly configuration: SchoolAiConfiguration }
  | { readonly status: 'error'; readonly message: string };

function getErrorMessage(error: unknown): string {
  if (!(error instanceof SchoolAiConfigurationRequestError)) {
    return 'Không thể hoàn tất thao tác cấu hình AI. Vui lòng thử lại.';
  }

  if (error.status === 401) {
    return 'Phiên đăng nhập không còn hợp lệ.';
  }

  if (error.status === 403) {
    return 'Tài khoản hiện không có quyền Quản trị hệ thống nhà trường.';
  }

  if (error.status === 409) {
    return 'Cấu hình AI đã thay đổi ở phiên khác. Hãy tải lại trước khi lưu.';
  }

  if (error.status === 503) {
    return 'Máy chủ chưa sẵn sàng lưu cấu hình AI. Vui lòng kiểm tra cấu hình triển khai.';
  }

  return error.message;
}

function getStatusLabel(configuration: SchoolAiConfiguration): string {
  if (!configuration.configured) {
    return 'Chưa cấu hình';
  }

  return configuration.status === 'ACTIVE' ? 'Đang hoạt động' : 'Đã tạm tắt';
}

function getStatusClass(configuration: SchoolAiConfiguration): string {
  if (!configuration.configured) {
    return 'border-slate-200 bg-slate-100 text-slate-600';
  }

  return configuration.status === 'ACTIVE'
    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
    : 'border-amber-200 bg-amber-50 text-amber-700';
}

function formatUpdatedAt(value: string | null): string | null {
  if (value === null) {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toLocaleString('vi-VN');
}

export function SchoolAiConfigurationPanel() {
  const [state, setState] = useState<ConfigurationState>({ status: 'loading' });
  const [model, setModel] = useState(defaultModel);
  const [status, setStatus] = useState<SchoolAiConfigurationStatus>('ACTIVE');
  const [apiKey, setApiKey] = useState('');
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const applyConfiguration = useCallback((configuration: SchoolAiConfiguration) => {
    setState({ status: 'ready', configuration });
    setModel(configuration.model ?? defaultModel);
    setStatus(configuration.status ?? 'ACTIVE');
    setApiKey('');
  }, []);

  const loadConfiguration = useCallback(async () => {
    setState({ status: 'loading' });
    setActionError(null);

    try {
      applyConfiguration(await getSchoolAiConfiguration());
    } catch (error: unknown) {
      setState({
        status: 'error',
        message: getErrorMessage(error),
      });
    }
  }, [applyConfiguration]);

  useEffect(() => {
    let active = true;

    void getSchoolAiConfiguration()
      .then((configuration) => {
        if (!active) {
          return;
        }

        applyConfiguration(configuration);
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
  }, [applyConfiguration]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    if (state.status !== 'ready' || saving) {
      return;
    }

    const normalizedModel = model.trim();
    const normalizedApiKey = apiKey.trim();

    if (normalizedModel.length === 0) {
      setActionError('Vui lòng nhập tên model Gemini.');
      setActionMessage(null);
      return;
    }

    if (!state.configuration.configured && normalizedApiKey.length === 0) {
      setActionError('Vui lòng nhập API key Gemini khi cấu hình lần đầu.');
      setActionMessage(null);
      return;
    }

    const input: UpdateSchoolAiConfigurationRequest = {
      model: normalizedModel,
      status,
      expectedRevision: state.configuration.revision,
      ...(normalizedApiKey.length > 0 ? { apiKey: normalizedApiKey } : {}),
    };

    setSaving(true);
    setActionError(null);
    setActionMessage(null);

    try {
      const updated = await updateSchoolAiConfiguration(input);
      applyConfiguration(updated);
      setActionMessage(
        updated.status === 'ACTIVE'
          ? 'Đã lưu cấu hình AI. Chức năng tạo đề xuất bằng AI đang được bật.'
          : 'Đã lưu cấu hình AI ở trạng thái tạm tắt.',
      );
    } catch (error: unknown) {
      setActionError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  if (state.status === 'loading') {
    return (
      <section className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <p className="text-sm text-slate-500">Đang tải cấu hình AI của nhà trường...</p>
      </section>
    );
  }

  if (state.status === 'error') {
    return (
      <section className="rounded-[28px] border border-red-200 bg-red-50 p-5 shadow-sm sm:p-6">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-red-700">Cấu hình AI</p>
        <p className="mt-2 text-sm leading-6 text-red-700">{state.message}</p>
        <button
          type="button"
          onClick={() => {
            void loadConfiguration();
          }}
          className="mt-4 rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-bold text-red-700"
        >
          Tải lại
        </button>
      </section>
    );
  }

  const configuration = state.configuration;
  const updatedAt = formatUpdatedAt(configuration.updatedAt);

  return (
    <section className="rounded-[28px] border border-blue-100 bg-[linear-gradient(135deg,#eff6ff_0%,#ffffff_58%,#f5f3ff_100%)] p-5 shadow-sm sm:p-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700">
            Trí tuệ nhân tạo
          </p>
          <h2 className="mt-2 text-xl font-black text-slate-950">Cấu hình AI của nhà trường</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            Cấu hình Gemini dùng riêng cho đơn vị trường học hiện tại. API key chỉ được gửi đến máy
            chủ để mã hóa và không được hiển thị lại sau khi lưu.
          </p>
        </div>

        <span
          className={[
            'w-fit rounded-full border px-3 py-1.5 text-xs font-bold',
            getStatusClass(configuration),
          ].join(' ')}
        >
          {getStatusLabel(configuration)}
        </span>
      </div>

      <form className="mt-5 space-y-4" onSubmit={(event) => void handleSubmit(event)}>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="space-y-1.5">
            <span className="text-xs font-bold text-slate-600">Nhà cung cấp</span>
            <input
              value="Google Gemini"
              readOnly
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-100 px-3 text-sm text-slate-600"
            />
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-bold text-slate-600">Model</span>
            <input
              value={model}
              onChange={(event) => setModel(event.target.value)}
              required
              disabled={saving}
              spellCheck={false}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:opacity-60"
            />
          </label>
        </div>

        <div className="grid gap-4 md:grid-cols-[1fr_220px]">
          <label className="space-y-1.5">
            <span className="text-xs font-bold text-slate-600">
              API key Gemini
              {configuration.configured ? ' (không bắt buộc khi cập nhật)' : ''}
            </span>
            <input
              type="password"
              value={apiKey}
              onChange={(event) => setApiKey(event.target.value)}
              required={!configuration.configured}
              disabled={saving}
              autoComplete="new-password"
              placeholder={
                configuration.configured
                  ? 'Để trống để giữ API key hiện tại'
                  : 'Nhập API key Gemini'
              }
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:opacity-60"
            />
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-bold text-slate-600">Trạng thái</span>
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as SchoolAiConfigurationStatus);
              }}
              disabled={saving}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:opacity-60"
            >
              <option value="ACTIVE">Bật</option>
              <option value="DISABLED">Tạm tắt</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
          <span>Provider: GEMINI</span>
          {configuration.revision !== null && <span>Revision: {configuration.revision}</span>}
          {updatedAt !== null && <span>Cập nhật: {updatedAt}</span>}
        </div>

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

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={saving}
            className="h-11 rounded-xl bg-blue-700 px-5 text-sm font-bold text-white disabled:opacity-50"
          >
            {saving ? 'Đang lưu...' : 'Lưu cấu hình AI'}
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => {
              void loadConfiguration();
            }}
            className="h-11 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 disabled:opacity-50"
          >
            Tải lại
          </button>
        </div>
      </form>
    </section>
  );
}
