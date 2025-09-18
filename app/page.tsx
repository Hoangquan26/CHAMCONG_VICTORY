import WeeklyView from '@/components/WeeklyView';

export default function Page() {
  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-white/60 backdrop-blur border shadow-sm p-4">
        <h2 className="text-lg font-semibold">Tuần này</h2>
        <p className="text-sm text-gray-600">Xem lịch theo ngày và ca</p>
        <div className="mt-3"><WeeklyView /></div>
      </section>
      <section className="grid grid-cols-2 gap-3">
        <a href="/schedule" className="rounded-2xl p-4 bg-gradient-to-br from-brand-100 to-brand-50 border shadow-sm hover:shadow transition">
          <div className="text-sm text-gray-600">Tạo</div>
          <div className="text-base font-semibold">Lên lịch dạy</div>
        </a>
        <a href="/payroll" className="rounded-2xl p-4 bg-gradient-to-br from-emerald-100 to-emerald-50 border shadow-sm hover:shadow transition">
          <div className="text-sm text-gray-600">Xem</div>
          <div className="text-base font-semibold">Tính lương</div>
        </a>
      </section>
    </div>
  );
}
