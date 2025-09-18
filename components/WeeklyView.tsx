"use client";
import React from 'react';
import { classifyShift } from '@/lib/date';
import { I } from '@/components/icons';

type Item = {
  id: string;
  date: string;
  location: string;
  startTime: string;
  endTime: string;
  periodsPlanned: number;
  status: 'scheduled' | 'completed' | 'cancelled';
  baseRate?: number;
  dayRateOverride?: number;
  wage?: number;
};

function toYMD(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function startOfWeekMonday(d: Date) {
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day; // Monday as first
  const nd = new Date(d);
  nd.setDate(d.getDate() + diff);
  nd.setHours(0, 0, 0, 0);
  return nd;
}

const VN_DAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

export default function WeeklyView() {
  const [start, setStart] = React.useState<string>(() => toYMD(startOfWeekMonday(new Date())));
  const [items, setItems] = React.useState<Item[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const days = React.useMemo(() => Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(start + 'T00:00:00');
    d.setDate(d.getDate() + i);
    return d;
  }), [start]);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/schedules/week?start=${start}&days=7`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Lỗi tải dữ liệu');
      setItems(data.items);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => { load(); /* eslint-disable-next-line */ }, [start]);

  const grouped = React.useMemo(() => {
    const map: Record<string, { morning: Item[]; afternoon: Item[]; evening: Item[] }> = {};
    for (const d of days) map[toYMD(d)] = { morning: [], afternoon: [], evening: [] };
    for (const it of items) {
      const key = it.date;
      const bucket = map[key];
      if (!bucket) continue;
      const shift = classifyShift(it.startTime);
      bucket[shift].push(it);
    }
    const sortByTime = (a: Item, b: Item) => a.startTime.localeCompare(b.startTime);
    for (const k of Object.keys(map)) {
      map[k].morning.sort(sortByTime);
      map[k].afternoon.sort(sortByTime);
      map[k].evening.sort(sortByTime);
    }
    return map;
  }, [items, days]);

  function DaySection({ d }: { d: Date }) {
    const key = toYMD(d);
    const g = grouped[key] || { morning: [], afternoon: [], evening: [] };
    const title = `${VN_DAYS[d.getDay()]} ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
    const today = toYMD(new Date()) === key;
    const Section = ({ label, arr }: { label: string; arr: Item[] }) => (
      <div>
        <div className="mb-1 text-[11px] text-gray-600">{label}</div>
        <div className="space-y-2">
          {arr.length === 0 && <div className="text-[11px] text-gray-400">Trống</div>}
          {arr.map((it) => (
            <div key={it.id} className="rounded-lg border bg-white/80 p-2 shadow-sm backdrop-blur">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1 text-[13px] font-medium"><I.Map className="text-brand-600" /> {it.location}</div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-gray-600">
                  <span className="inline-flex items-center gap-1"><I.Clock className="text-gray-500" /> {it.startTime}–{it.endTime}</span>
                  {(() => {
                    const rate = Number((it as any).dayRateOverride ?? (it as any).baseRate ?? 0);
                    const est = it.status === 'completed' ? Number((it as any).wage ?? 0) : rate * Number(it.periodsPlanned ?? 0);
                    return est > 0 ? (
                      <span className="inline-flex items-center gap-1 text-gray-700">≈ {est.toLocaleString('vi-VN')} đ</span>
                    ) : null;
                  })()}
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] ${
                      it.status === 'completed'
                        ? 'bg-green-100 text-green-700'
                        : it.status === 'cancelled'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-yellow-100 text-yellow-700'
                    }`}
                  >
                    {it.status === 'completed' ? 'Đã chấm' : it.status === 'cancelled' ? 'Đã hủy' : 'Chưa chấm'}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
    return (
      <section className={`min-w-[220px] rounded-2xl border p-3 shadow-sm backdrop-blur ${today ? 'bg-emerald-50/70 ring-2 ring-emerald-500/60' : 'bg-white/60'}`}>
        <div className="mb-2 text-center text-sm font-semibold">{title}</div>
        <div className="grid grid-cols-1 gap-3">
          <Section label="Sáng" arr={g.morning} />
          <Section label="Chiều" arr={g.afternoon} />
          <Section label="Tối" arr={g.evening} />
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <button className="rounded-full border bg-white/80 px-3 py-2 shadow tap-active" onClick={() => {
          const d = new Date(start + 'T00:00:00'); d.setDate(d.getDate() - 7); setStart(toYMD(startOfWeekMonday(d)));
        }}>
          ‹ Tuần trước
        </button>
        <div className="inline-flex items-center gap-2 text-sm text-gray-700"><I.Add /> Bắt đầu {start}</div>
        <button className="rounded-full border bg-white/80 px-3 py-2 shadow tap-active" onClick={() => {
          const d = new Date(start + 'T00:00:00'); d.setDate(d.getDate() + 7); setStart(toYMD(startOfWeekMonday(d)));
        }}>
          Tuần sau ›
        </button>
      </div>
      {error && <div className="text-sm text-red-600">{error}</div>}
      {loading && <div className="text-sm text-gray-600">Đang tải...</div>}
      {!loading && (
        <div className="overflow-x-auto">
          <div className="grid auto-cols-[220px] grid-flow-col gap-3">
            {days.map((d) => (
              <DaySection key={d.toISOString()} d={d} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
