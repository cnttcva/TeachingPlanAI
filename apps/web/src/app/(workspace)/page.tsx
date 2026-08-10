import Link from 'next/link';

const overviewMetrics = [
  {
    label: 'Kế hoạch giáo dục',
    value: '0',
    description: 'Chưa có kế hoạch được tạo',
    valueClass: 'text-blue-700',
    badgeClass: 'bg-blue-50 text-blue-700',
  },
  {
    label: 'Chờ rà soát',
    value: '0',
    description: 'Không có hồ sơ tồn đọng',
    valueClass: 'text-amber-700',
    badgeClass: 'bg-amber-50 text-amber-700',
  },
  {
    label: 'Module dữ liệu',
    value: '13',
    description: 'Các schema nền tảng đã sẵn sàng',
    valueClass: 'text-violet-700',
    badgeClass: 'bg-violet-50 text-violet-700',
  },
  {
    label: 'Dịch vụ ứng dụng',
    value: '3/3',
    description: 'Web, API và Worker hoạt động',
    valueClass: 'text-emerald-700',
    badgeClass: 'bg-emerald-50 text-emerald-700',
  },
] as const;

const dashboardModules = [
  {
    code: 'KH',
    title: 'Kế hoạch giáo dục',
    description: 'Tạo mới, tải lên và quản lý kế hoạch giáo dục môn học hoặc lớp học.',
    iconClass: 'bg-blue-50 text-blue-700',
  },
  {
    code: 'NS',
    title: 'Tích hợp năng lực số',
    description: 'Phân tích nội dung bài học và đề xuất năng lực số phù hợp.',
    iconClass: 'bg-violet-50 text-violet-700',
  },
  {
    code: 'HT',
    title: 'Điều kiện hạ tầng CNTT',
    description: 'Khai báo thiết bị, kết nối, phần mềm và điều kiện dạy học thực tế.',
    iconClass: 'bg-cyan-50 text-cyan-700',
  },
  {
    code: 'RAG',
    title: 'Kho tri thức RAG',
    description: 'Quản lý chương trình, văn bản, khung năng lực và tài liệu tham chiếu.',
    iconClass: 'bg-indigo-50 text-indigo-700',
  },
  {
    code: 'PD',
    title: 'Rà soát và phê duyệt',
    description: 'Giáo viên chỉnh sửa; tổ chuyên môn và cán bộ quản lý thực hiện rà soát.',
    iconClass: 'bg-amber-50 text-amber-700',
  },
  {
    code: 'DOC',
    title: 'Xuất kế hoạch Word',
    description: 'Chốt nội dung và xuất kế hoạch giáo dục theo đúng mẫu quy định.',
    iconClass: 'bg-emerald-50 text-emerald-700',
  },
] as const;

const workflowSteps = [
  {
    number: '01',
    title: 'Tiếp nhận kế hoạch',
    description: 'Giáo viên tải lên kế hoạch giáo dục chưa được tích hợp năng lực số.',
  },
  {
    number: '02',
    title: 'Khai báo điều kiện',
    description: 'Ghi nhận hạ tầng CNTT, thiết bị và đặc điểm thực tế của lớp học.',
  },
  {
    number: '03',
    title: 'AI phân tích và gợi ý',
    description: 'Đối chiếu kho tri thức để đề xuất nội dung tích hợp phù hợp.',
  },
  {
    number: '04',
    title: 'Rà soát và hoàn thiện',
    description: 'Giáo viên xem, sửa, xóa hoặc bổ sung các đề xuất của hệ thống.',
  },
  {
    number: '05',
    title: 'Chốt và xuất bản',
    description: 'Phê duyệt nội dung cuối cùng và xuất file kế hoạch Word.',
  },
] as const;

const platformServices = [
  {
    name: 'Web Application',
    detail: 'Next.js · Cổng 3000',
  },
  {
    name: 'API Service',
    detail: 'NestJS · Cổng 3001',
  },
  {
    name: 'Worker Service',
    detail: 'NestJS · Cổng 3002',
  },
  {
    name: 'PostgreSQL',
    detail: '13 module schema · Drizzle ORM',
  },
  {
    name: 'Redis và MinIO',
    detail: 'Cache, hàng đợi và lưu trữ tệp',
  },
] as const;

export default function Home() {
  return (
    <div className="space-y-7">
      <section className="relative overflow-hidden rounded-[30px] border border-blue-100 bg-[linear-gradient(135deg,#eff6ff_0%,#ffffff_50%,#eef2ff_100%)] p-6 shadow-[0_24px_70px_rgba(30,64,175,0.09)] sm:p-8 lg:p-10">
        <div
          aria-hidden="true"
          className="absolute -top-24 -right-20 h-72 w-72 rounded-full bg-blue-200/30 blur-3xl"
        />

        <div className="relative grid items-center gap-8 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/80 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-blue-700 shadow-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Nền tảng kỹ thuật đã sẵn sàng
            </span>

            <h1 className="mt-5 text-3xl font-black tracking-[-0.045em] text-slate-950 sm:text-4xl lg:text-5xl">
              Tổng quan
              <span className="block text-blue-700">Teaching Plan AI</span>
            </h1>

            <p className="mt-5 max-w-3xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
              Hỗ trợ giáo viên xây dựng kế hoạch giáo dục, phân tích nội dung bài học và tích hợp
              năng lực số phù hợp với điều kiện thực tế của nhà trường.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/education-plans"
                className="flex h-12 items-center justify-center rounded-2xl bg-blue-700 px-5 text-sm font-bold text-white shadow-lg shadow-blue-700/20 transition hover:bg-blue-800"
              >
                Tạo kế hoạch đầu tiên
              </Link>

              <button
                type="button"
                disabled
                className="h-12 rounded-2xl border border-slate-200 bg-white/80 px-5 text-sm font-bold text-slate-700 opacity-80 shadow-sm"
              >
                Xem hướng dẫn quy trình
              </button>
            </div>

            <p className="mt-3 text-xs text-slate-500">
              Chức năng tạo Kế hoạch giáo dục đã sẵn sàng để bắt đầu sử dụng.
            </p>
          </div>

          <div className="rounded-[26px] border border-white/80 bg-white/80 p-5 shadow-xl shadow-blue-950/[0.06] backdrop-blur">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
                  Tiến độ nền tảng
                </p>
                <p className="mt-2 text-3xl font-black text-slate-950">G0 hoàn tất</p>
              </div>

              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-emerald-50 text-xl font-black text-emerald-700">
                ✓
              </span>
            </div>

            <div className="mt-5 h-2 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full w-full rounded-full bg-[linear-gradient(90deg,#2563eb,#4f46e5,#10b981)]" />
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Giai đoạn</p>
                <p className="mt-1 text-sm font-bold text-slate-900">G1 · Giao diện</p>
              </div>

              <div className="rounded-2xl bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Trạng thái</p>
                <p className="mt-1 text-sm font-bold text-emerald-700">Đang phát triển</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Chỉ số tổng quan">
        {overviewMetrics.map((metric) => (
          <article
            key={metric.label}
            className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-500">{metric.label}</p>
                <p className={`mt-2 text-3xl font-black ${metric.valueClass}`}>{metric.value}</p>
              </div>

              <span className={`rounded-xl px-2.5 py-1 text-[10px] font-bold ${metric.badgeClass}`}>
                Hệ thống
              </span>
            </div>

            <p className="mt-3 text-xs leading-5 text-slate-500">{metric.description}</p>
          </article>
        ))}
      </section>

      <section>
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700">
              Không gian nghiệp vụ
            </p>
            <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-950">
              Các phân hệ chính
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
              Các phân hệ bao phủ toàn bộ vòng đời xây dựng, rà soát và xuất bản kế hoạch giáo dục.
            </p>
          </div>

          <span className="w-fit rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600">
            6 phân hệ
          </span>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {dashboardModules.map((module) => (
            <article
              key={module.title}
              className="rounded-[26px] border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-xl"
            >
              <div className="flex items-start justify-between gap-4">
                <span
                  className={`grid h-12 min-w-12 place-items-center rounded-2xl px-2 text-xs font-black ${module.iconClass}`}
                >
                  {module.code}
                </span>

                <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                  Sắp triển khai
                </span>
              </div>

              <h3 className="mt-5 text-lg font-bold text-slate-950">{module.title}</h3>

              <p className="mt-2 text-sm leading-6 text-slate-500">{module.description}</p>

              <div className="mt-5 flex items-center gap-2 text-xs font-bold text-slate-400">
                <span className="h-px flex-1 bg-slate-100" />
                Chưa kích hoạt
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.75fr)]">
        <article className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-violet-700">
            Quy trình nghiệp vụ
          </p>

          <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-950">
            Từ kế hoạch ban đầu đến file Word hoàn chỉnh
          </h2>

          <ol className="mt-6 space-y-3">
            {workflowSteps.map((step) => (
              <li
                key={step.number}
                className="flex gap-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-4"
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white text-xs font-black text-blue-700 shadow-sm">
                  {step.number}
                </span>

                <div>
                  <h3 className="text-sm font-bold text-slate-900">{step.title}</h3>
                  <p className="mt-1 text-sm leading-6 text-slate-500">{step.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </article>

        <div className="space-y-5">
          <article className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
              Trạng thái hệ thống
            </p>

            <h2 className="mt-2 text-xl font-black tracking-tight text-slate-950">
              Các dịch vụ nền tảng
            </h2>

            <div className="mt-5 space-y-3">
              {platformServices.map((service) => (
                <div
                  key={service.name}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">{service.name}</p>
                    <p className="mt-1 truncate text-xs text-slate-500">{service.detail}</p>
                  </div>

                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Sẵn sàng
                  </span>
                </div>
              ))}
            </div>
          </article>

          <article className="rounded-[28px] border border-blue-600 bg-blue-700 p-5 text-white shadow-lg shadow-blue-950/10 sm:p-6">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-100">
              Công việc ưu tiên
            </p>

            <h2 className="mt-3 text-xl font-black">Xây dựng chức năng tạo kế hoạch</h2>

            <p className="mt-3 text-sm leading-6 text-blue-100">
              Giai đoạn tiếp theo sẽ triển khai hồ sơ người dùng, đơn vị trường học và luồng tiếp
              nhận kế hoạch giáo dục ban đầu.
            </p>

            <div className="mt-5 rounded-2xl border border-white/15 bg-white/10 p-3">
              <p className="text-xs font-semibold text-blue-100">Trạng thái hiện tại</p>
              <p className="mt-1 text-sm font-bold">Dashboard cơ bản đã sẵn sàng kiểm thử</p>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
