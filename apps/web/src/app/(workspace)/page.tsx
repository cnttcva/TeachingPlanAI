import Link from 'next/link';

import {
  getUpstreamApiUrl,
  readSessionToken,
} from '@/features/authentication/authentication-bff';

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readFinalizedEducationPlanCount(value: unknown): number | null {
  if (!isRecord(value)) {
    return null;
  }

  const count = value['finalizedEducationPlanCount'];

  if (typeof count !== 'number' || !Number.isInteger(count) || count < 0) {
    return null;
  }

  return count;
}

async function readDashboardFinalizedEducationPlanCount(): Promise<number | null> {
  try {
    const sessionToken = await readSessionToken();

    if (sessionToken === null) {
      return null;
    }

    const response = await fetch(
      getUpstreamApiUrl('education-plan-dashboard/summary'),
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        cache: 'no-store',
      },
    );

    if (!response.ok) {
      return null;
    }

    const payload: unknown = await response.json().catch(() => null);
    return readFinalizedEducationPlanCount(payload);
  } catch {
    return null;
  }
}

const dashboardModules = [
  {
    code: 'KH',
    title: 'KHGD của giáo viên',
    description: 'Tạo mới và quản lý kế hoạch dạy học.',
    iconClass: 'bg-blue-50 text-blue-700',
    accentClass: 'from-blue-500/10 to-blue-50/20',
  },
  {
    code: 'NS',
    title: 'Tích hợp năng lực số',
    description: 'Phân tích nội dung bài học và đề xuất.',
    iconClass: 'bg-violet-50 text-violet-700',
    accentClass: 'from-violet-500/10 to-violet-50/20',
  },
  {
    code: 'HT',
    title: 'Điều kiện hạ tầng CNTT',
    description: 'Khai báo thiết bị, phần mềm và điều kiện.',
    iconClass: 'bg-cyan-50 text-cyan-700',
    accentClass: 'from-cyan-500/10 to-cyan-50/20',
  },
  {
    code: 'RAG',
    title: 'Kho tri thức RAG',
    description: 'Quản lý chương trình, văn bản và tài liệu.',
    iconClass: 'bg-orange-50 text-orange-700',
    accentClass: 'from-orange-500/10 to-orange-50/20',
  },
  {
    code: 'PD',
    title: 'Rà soát và phê duyệt',
    description: 'Giáo viên hoàn thiện, tổ chuyên môn rà soát.',
    iconClass: 'bg-rose-50 text-rose-700',
    accentClass: 'from-rose-500/10 to-rose-50/20',
  },
  {
    code: 'DOC',
    title: 'Xuất kế hoạch Word',
    description: 'Chốt nội dung và xuất file theo mẫu.',
    iconClass: 'bg-emerald-50 text-emerald-700',
    accentClass: 'from-emerald-500/10 to-emerald-50/20',
  },
] as const;

const moduleIcons = {
  KH: (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="5" y="4" width="14" height="16" rx="2" />
      <path d="M9 4V2h6v2M8 10h8M8 14h8M8 18h5" />
    </svg>
  ),
  NS: (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
      <rect x="4" y="13" width="3" height="7" rx="1" />
      <rect x="9" y="10" width="3" height="10" rx="1" />
      <rect x="14" y="6" width="3" height="14" rx="1" />
      <rect x="19" y="3" width="2" height="17" rx="1" />
    </svg>
  ),
  HT: (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 11 12 4l9 7M6 10v10h12V10M10 20v-6h4v6" />
    </svg>
  ),
  RAG: (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
      <path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
    </svg>
  ),
  PD: (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <rect x="4" y="3" width="11" height="16" rx="2" />
      <path d="M7 8h5M7 12h5M7 16h3" />
      <circle cx="17" cy="16" r="3" />
      <path d="m19.2 18.2 2 2" />
    </svg>
  ),
  DOC: (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 3h8l4 4v14H6V3Z" />
      <path d="M14 3v5h4M8 11l1.5 6 2.5-4 2.5 4L16 11" />
    </svg>
  ),
} as const;
const workflowSteps = [
  {
    number: '01',
    title: 'Tiếp nhận kế hoạch',
  },
  {
    number: '02',
    title: 'Khai báo điều kiện',
  },
  {
    number: '03',
    title: 'AI phân tích và gợi ý',
  },
  {
    number: '04',
    title: 'Rà soát và hoàn thiện',
  },
  {
    number: '05',
    title: 'Chốt và xuất bản',
  },
] as const;

export default async function Home() {
  const finalizedEducationPlanCount =
    await readDashboardFinalizedEducationPlanCount();

  const overviewMetrics = [
    {
      label: 'Kế hoạch đã chốt',
      value:
        finalizedEducationPlanCount === null
          ? '—'
          : String(finalizedEducationPlanCount),
      description:
        finalizedEducationPlanCount === null
          ? 'Chưa tải được số liệu'
          : 'Kế hoạch giáo dục đã chốt trong đơn vị',
      valueClass: 'text-blue-700',
      iconClass: 'bg-blue-50 text-blue-700',
      icon: 'KH',
    },
    {
      label: 'Chờ rà soát',
      value: '0',
      description: 'Không có hồ sơ tồn đọng',
      valueClass: 'text-amber-700',
      iconClass: 'bg-amber-50 text-amber-700',
      icon: 'RS',
    },
    {
      label: 'Module dữ liệu',
      value: '13',
      description: 'Nguồn dữ liệu đã sẵn sàng',
      valueClass: 'text-violet-700',
      iconClass: 'bg-violet-50 text-violet-700',
      icon: 'DL',
    },
    {
      label: 'Trạng thái hệ thống',
      value: 'Ổn định',
      description: 'Sẵn sàng sử dụng',
      valueClass: 'text-emerald-700',
      iconClass: 'bg-emerald-50 text-emerald-700',
      icon: '☑',
    },
  ] as const;

  return (
    <div className="space-y-5 pb-2">
      <section className="relative overflow-hidden rounded-[30px] border border-blue-100 bg-[linear-gradient(125deg,#ffffff_0%,#f8fbff_46%,#eef5ff_100%)] shadow-[0_24px_70px_rgba(30,64,175,0.08)]">
        <div
          aria-hidden="true"
          className="absolute -left-24 -top-32 h-80 w-80 rounded-full bg-cyan-200/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-blue-300/25 blur-3xl"
        />

        <div className="relative grid min-h-[350px] items-center gap-6 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_430px] lg:p-10">
          <div className="relative z-10">
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/90 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.13em] text-blue-700 shadow-sm">
              <span className="text-base leading-none text-blue-600">✦</span>
              Nền tảng kỹ thuật đã sẵn sàng
            </span>

            <h1 className="mt-5 text-4xl font-extrabold tracking-[-0.035em] text-slate-950 sm:text-[44px] lg:text-[46px]">
              Tổng quan
              <span className="mt-1 block bg-[linear-gradient(90deg,#2563eb,#4f46e5)] bg-clip-text text-transparent">
                Teaching Plan AI
              </span>
            </h1>

            <p className="mt-5 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base sm:leading-7">
              Hỗ trợ giáo viên xây dựng kế hoạch giáo dục, phân tích nội dung bài học
              và tích hợp năng lực số phù hợp với điều kiện thực tế của nhà trường.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/education-plans"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-blue-700 px-6 text-sm font-bold text-white shadow-lg shadow-blue-700/20 transition hover:-translate-y-0.5 hover:bg-blue-800"
              >
                <span className="text-xl font-light leading-none">＋</span>
                Tạo kế hoạch
              </Link>

              <a
                href="#huong-dan-quy-trinh"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white/90 px-6 text-sm font-bold text-slate-700 shadow-sm transition hover:border-blue-200 hover:text-blue-700"
              >
                <span aria-hidden="true">▣</span>
                Hướng dẫn quy trình
              </a>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="relative hidden h-[300px] bg-contain bg-center bg-no-repeat lg:block [&>*]:hidden"
            style={{ backgroundImage: "url('/images/teaching-plan-overview-hero.png')" }}
          >
            <div className="absolute left-3 top-14 h-14 w-14 rounded-2xl bg-gradient-to-br from-cyan-400 to-emerald-400 shadow-lg shadow-cyan-500/20">
              <div className="flex h-full items-end justify-center gap-1 pb-3">
                <span className="h-3 w-1.5 rounded-full bg-white/90" />
                <span className="h-6 w-1.5 rounded-full bg-white/90" />
                <span className="h-9 w-1.5 rounded-full bg-white/90" />
              </div>
            </div>

            <div className="absolute bottom-7 left-14 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-violet-400 to-indigo-500 text-2xl text-white shadow-lg shadow-violet-500/20">
              ◫
            </div>

            <div className="relative ml-10 w-[320px] rounded-[28px] border border-blue-100 bg-white/90 p-5 shadow-[0_25px_65px_rgba(37,99,235,0.16)] backdrop-blur">
              <div className="flex items-center justify-between">
                <div>
                  <div className="h-2.5 w-14 rounded-full bg-blue-500" />
                  <div className="mt-3 h-2 w-28 rounded-full bg-slate-100" />
                  <div className="mt-2 h-2 w-20 rounded-full bg-slate-100" />
                </div>

                <div
                  className="h-20 w-20 rounded-full shadow-inner"
                  style={{
                    background:
                      'conic-gradient(#2563eb 0 25%, #14b8a6 25% 50%, #a855f7 50% 73%, #f59e0b 73% 100%)',
                  }}
                >
                  <div className="m-[18px] h-11 w-11 rounded-full bg-white" />
                </div>
              </div>

              <div className="mt-6 rounded-2xl bg-slate-50 p-4">
                <div className="flex h-20 items-end gap-2">
                  <span className="h-7 w-5 rounded-t-lg bg-cyan-300" />
                  <span className="h-11 w-5 rounded-t-lg bg-blue-400" />
                  <span className="h-16 w-5 rounded-t-lg bg-blue-600" />
                  <span className="h-9 w-5 rounded-t-lg bg-violet-400" />
                  <span className="h-14 w-5 rounded-t-lg bg-indigo-500" />
                  <div className="ml-3 flex-1 space-y-2 pb-1">
                    <div className="h-2 rounded-full bg-slate-200" />
                    <div className="h-2 w-4/5 rounded-full bg-slate-200" />
                    <div className="h-2 w-2/3 rounded-full bg-slate-200" />
                  </div>
                </div>
              </div>
            </div>

            <div className="absolute right-4 top-4 rotate-6">
              <div className="h-16 w-28 rounded-[50%_50%_12%_12%] bg-gradient-to-br from-blue-600 to-indigo-800 shadow-xl" />
              <div className="mx-auto -mt-1 h-2 w-20 rounded-full bg-blue-900" />
              <div className="absolute -right-2 top-7 h-16 w-0.5 bg-amber-400">
                <span className="absolute -bottom-1 -left-1 h-3 w-2 rounded-full bg-amber-400" />
              </div>
            </div>

            <span className="absolute right-0 top-16 text-2xl text-blue-400">✦</span>
            <span className="absolute left-20 top-4 text-lg text-violet-400">✦</span>
          </div>
        </div>
      </section>

      <section className="grid items-stretch gap-4 xl:grid-cols-[minmax(0,1fr)_330px]">
        <article className="rounded-[22px] border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2">
            <span className="h-5 w-1 rounded-full bg-blue-600" />
            <h2 className="text-lg font-black tracking-tight text-slate-950">
              Các phân hệ chính
            </h2>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
            {dashboardModules.map((module) => (
              <article
                key={module.title}
                className={`group relative min-h-[138px] overflow-hidden rounded-[18px] border border-slate-100 bg-white px-3 py-3 text-center shadow-[0_3px_12px_rgba(15,23,42,0.04)] transition duration-200 hover:-translate-y-0.5 hover:border-blue-100 hover:shadow-md`}
              >
                <span
                  className={`mx-auto grid h-10 w-10 place-items-center rounded-xl shadow-sm ${module.iconClass}`}
                >
                  {moduleIcons[module.code]}





                </span>

                <h3 className="mt-3 text-[12px] font-bold leading-[18px] text-slate-900">
                  {module.title}
                </h3>

                <p className="mt-2 text-[10px] leading-[16px] text-slate-500">
                  {module.description}
                </p>
              </article>
            ))}
          </div>
        </article>

        <article
          id="huong-dan-quy-trinh"
          className="scroll-mt-6 overflow-hidden rounded-[22px] border border-indigo-100 bg-[linear-gradient(145deg,#ffffff_0%,#f3f1ff_100%)] p-4 shadow-sm"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="h-5 w-1 rounded-full bg-violet-600" />
                <h2 className="whitespace-nowrap text-[16px] font-black text-slate-950">
                  Hướng dẫn quy trình
                </h2>
              </div>

              <p className="mt-2 text-xs leading-5 text-slate-500">
                5 bước từ tạo kế hoạch đến xuất file Word.
              </p>
            </div>

            <span className="grid h-20 w-24 shrink-0 place-items-center rounded-[22px] bg-[linear-gradient(145deg,#eef2ff,#ddd6fe)] text-violet-600 shadow-sm">
              ☑
            </span>
          </div>
                <details className="group mt-4">
            <summary className="flex cursor-pointer list-none items-center justify-center rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-blue-800">
              <span>Xem hướng dẫn →</span>
              <span
                aria-hidden="true"
                className="text-base transition-transform group-open:rotate-180"
              >
                ⌄
              </span>
            </summary>

            <ol className="mt-2 space-y-2">
              {workflowSteps.map((step) => (
                <li
                  key={step.number}
                  className="flex items-center gap-3 rounded-xl border border-white/90 bg-white/75 px-3 py-2.5"
                >
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-blue-50 text-[10px] font-black text-blue-700">
                    {step.number}
                  </span>

                  <span className="text-xs font-semibold leading-5 text-slate-700">
                    {step.title}
                  </span>
                </li>
              ))}
            </ol>
          </details>
        </article>
      </section>

      <section
        className="rounded-[26px] border border-slate-200 bg-white p-4 shadow-sm"
        aria-label="Chỉ số tổng quan"
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {overviewMetrics.map((metric) => (
            <article
              key={metric.label}
              className="flex min-h-[108px] items-center gap-4 rounded-2xl border border-slate-100 bg-slate-50/60 p-4"
            >
              <span
                className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-xs font-black ${metric.iconClass}`}
              >
                {metric.icon}
              </span>

              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-500">
                  {metric.label}
                </p>

                <p className={`mt-1 text-2xl font-black tracking-tight ${metric.valueClass}`}>
                  {metric.value}
                </p>

                <p className="mt-1 truncate text-[11px] text-slate-500">
                  {metric.description}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
