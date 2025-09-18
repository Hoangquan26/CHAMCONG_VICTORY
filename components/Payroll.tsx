"use client";
import { useEffect, useState } from 'react';

type Row = {
  id: string;
  date: string;
  location: string;
  startTime: string;
  endTime: string;
  periodsTaught: number;
  wage: number;
  status: string;
};

export default function Payroll() {
  const today = new Date();
  const ym = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  const [month, setMonth] = useState<string>(ym);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<Row[]>([]);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/payroll?month=${month}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Lỗi tải dữ liệu');
      setRows(data.items);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month]);

  const totalCompleted = rows.filter((r) => r.status === 'completed');
  const totalWage = totalCompleted.reduce((s, r) => s + (Number(r.wage) || 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <input type="month" className="rounded border px-3 py-2" value={month} onChange={(e) => setMonth(e.target.value)} />
        <button onClick={load} className="rounded bg-gray-100 px-3 py-2 text-sm">Tải</button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white/80 backdrop-blur border shadow-sm p-4">
          <div className="text-xs text-gray-600">Lịch đã chấm</div>
          <div className="text-2xl font-semibold">{totalCompleted.length}</div>
        </div>
        <div className="rounded-2xl bg-white/80 backdrop-blur border shadow-sm p-4">
          <div className="text-xs text-gray-600">Tổng lương</div>
          <div className="text-2xl font-semibold">{totalWage.toLocaleString('vi-VN')} đ</div>
        </div>
      </div>
      {error && <div className="text-sm text-red-600">{error}</div>}
      <div className="space-y-2">
        {rows.map((r) => (
          <div key={r.id} className="rounded-2xl bg-white/80 backdrop-blur border shadow-sm p-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">{r.date} · {r.location}</div>
                <div className="text-sm text-gray-600">{r.startTime}–{r.endTime} · {r.periodsTaught} tiết</div>
              </div>
              <div className="text-right">
                <div className="text-sm font-semibold">{Number(r.wage || 0).toLocaleString('vi-VN')} đ</div>
                <div className={`text-xs ${r.status === 'completed' ? 'text-green-700' : r.status === 'cancelled' ? 'text-red-700' : 'text-yellow-700'}`}>
                  {r.status === 'completed' ? 'Đã chấm' : r.status === 'cancelled' ? 'Đã hủy' : 'Chưa chấm'}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
