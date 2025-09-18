"use client";
import React from 'react';
import { I } from '@/components/icons';

type Item = {
  id: string;
  location: string;
  startTime: string;
  endTime: string;
  status: string;
};

function group(items: Item[]) {
  const buckets: Record<'morning'|'afternoon'|'evening', Item[]> = { morning: [], afternoon: [], evening: [] };
  const classify = (hh: string) => {
    const h = parseInt(hh.split(':')[0] || '0', 10);
    if (h < 12) return 'morning' as const; if (h < 17) return 'afternoon' as const; return 'evening' as const;
  };
  for (const it of items) buckets[classify(it.startTime)].push(it);
  const sort = (a: Item, b: Item) => a.startTime.localeCompare(b.startTime);
  buckets.morning.sort(sort); buckets.afternoon.sort(sort); buckets.evening.sort(sort);
  return buckets;
}

export default function TodayCompact() {
  const [items, setItems] = React.useState<Item[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const today = new Date().toISOString().slice(0, 10);

  async function load() {
    setLoading(true); setError(null);
    try {
      const res = await fetch(`/api/schedules?date=${today}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Lỗi tải dữ liệu');
      setItems((data.items || []).map((r: any) => ({ id: r.id, location: r.location, startTime: r.startTime, endTime: r.endTime, status: r.status })));
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  }

  React.useEffect(() => { load(); }, []);

  const g = group(items);
  const shiftCount = (g.morning.length>0?1:0) + (g.afternoon.length>0?1:0) + (g.evening.length>0?1:0);

  const Section = ({ title, arr }: { title: string; arr: Item[] }) => (
    <div>
      <div className="text-xs text-gray-600 mb-1">{title}</div>
      <div className="space-y-2">
        {arr.length === 0 && <div className="text-xs text-gray-400">Trống</div>}
        {arr.map((it) => (
          <div key={it.id} className="rounded-xl bg-white/80 backdrop-blur border shadow-sm p-3">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="text-sm font-medium flex items-center gap-1"><I.Map className="text-brand-600" /> {it.location}</div>
                <div className="text-xs text-gray-600 flex items-center gap-2">
                  <span className="inline-flex items-center gap-1"><I.Clock className="text-gray-500" /> {it.startTime}–{it.endTime}</span>
                </div>
              </div>
              <span className={`text-[11px] px-2 py-0.5 rounded-full ${it.status==='completed'?'bg-green-100 text-green-700':'bg-yellow-100 text-yellow-700'}`}>{it.status==='completed'?'Đã chấm':'Chưa chấm'}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  function LevelBar() {
    const filled = shiftCount; // 0..3+
    const seg = (idx: number) => (
      <div key={idx} className={`h-1.5 rounded-full ${filled >= idx ? 'bg-brand-600' : 'bg-gray-200'}`} />
    );
    return (
      <div className="mt-3 grid grid-cols-3 gap-1">
        {seg(1)}{seg(2)}{seg(3)}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {error && <div className="text-sm text-red-600">{error}</div>}
      {loading && <div className="text-sm text-gray-600">Đang tải...</div>}
      {!loading && (
        <>
          <div className="grid grid-cols-1 gap-3">
            <Section title="Sáng" arr={g.morning} />
            <Section title="Chiều" arr={g.afternoon} />
            <Section title="Tối" arr={g.evening} />
          </div>
          <LevelBar />
        </>
      )}
    </div>
  );
}

