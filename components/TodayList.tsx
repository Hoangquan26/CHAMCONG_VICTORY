"use client";

import { useEffect, useMemo, useState } from 'react';
import { classifyShift } from '@/lib/date';
import { I } from '@/components/icons';
import { useToast } from '@/components/ui/ToastProvider';
import { AlertDialog } from '@/components/ui/AlertDialog';

type Item = {
  id: string;
  teacherName: string;
  location: string;
  date: string;
  startTime: string;
  endTime: string;
  baseRate: number;
  periodsPlanned: number;
  periodsTaught: number;
  status: 'scheduled' | 'completed' | 'cancelled';
  dayRateOverride?: number;
  wage?: number;
};

export default function TodayList({ compact = false }: { compact?: boolean }) {
  const [date, setDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingCancel, setPendingCancel] = useState<Item | null>(null);
  const { push } = useToast();

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/schedules?date=${date}&t=${Date.now()}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Không tải được dữ liệu');
      const normalized: Item[] = (data.items ?? []).map((r: any) => ({
        id: r.id,
        teacherName: r.teacherName,
        location: r.location,
        date: r.date,
        startTime: r.startTime,
        endTime: r.endTime,
        baseRate: Number(r.baseRate ?? 0),
        periodsPlanned: Number(r.periodsPlanned ?? 0),
        periodsTaught: Number(r.periodsTaught ?? 0),
        status: (r.status ?? 'scheduled') as Item['status'],
        wage: Number(r.wage ?? 0),
        dayRateOverride:
          r.dayRateOverride === '' || r.dayRateOverride === null || r.dayRateOverride === 'null'
            ? undefined
            : Number(r.dayRateOverride),
      }));
      setItems(normalized);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  const groups = useMemo(() => {
    const buckets: Record<'morning' | 'afternoon' | 'evening', Item[]> = {
      morning: [],
      afternoon: [],
      evening: [],
    };
    for (const it of items) {
      const shift = classifyShift(it.startTime);
      buckets[shift].push(it);
    }
    const sortByTime = (a: Item, b: Item) => a.startTime.localeCompare(b.startTime);
    buckets.morning.sort(sortByTime);
    buckets.afternoon.sort(sortByTime);
    buckets.evening.sort(sortByTime);
    return buckets;
  }, [items]);

  const summary = useMemo(() => {
    const total = items.length;
    const completed = items.filter((it) => it.status === 'completed').length;
    const cancelled = items.filter((it) => it.status === 'cancelled').length;
    const wage = items.reduce((sum, it) => sum + (Number(it.wage) || 0), 0);
    return { total, completed, cancelled, wage };
  }, [items]);

  async function submitAttendance(it: Item, periodsTaught: number, dayRateOverride?: number) {
    try {
      const payload = { id: it.id, date, periodsTaught, dayRateOverride };
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Chấm công thất bại');
      await load();
      push({ intent: 'success', title: 'Đã chấm công', description: `${it.location} - ${it.startTime}-${it.endTime}` });
    } catch (error: any) {
      push({ intent: 'error', title: 'Không thể chấm công', description: error?.message });
    }
  }

  function askCancel(it: Item) {
    setPendingCancel(it);
  }

  async function confirmCancel(it: Item) {
    try {
      const res = await fetch('/api/schedules/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: it.id, date, reason: '' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Hủy lịch thất bại');
      push({ intent: 'info', title: 'Đã hủy lịch', description: `${it.location} - ${it.startTime}-${it.endTime}` });
      await load();
    } catch (error: any) {
      push({ intent: 'error', title: 'Không thể hủy lịch', description: error?.message });
    } finally {
      setPendingCancel(null);
    }
  }

  function Group({ title, data }: { title: string; data: Item[] }) {
    return (
      <section className="mt-4">
        {!compact && <h3 className="mb-2 text-base font-semibold text-gray-900">{title}</h3>}
        <div className="space-y-3">
          {data.length === 0 && <div className="text-sm text-gray-500">Không có ca</div>}
          {data.map((it) => (
            <div key={it.id} className="rounded-2xl border border-white/60 bg-white/80 p-3 shadow-sm backdrop-blur">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1 font-medium text-gray-900">
                    <I.Map className="text-brand-600" /> {it.location}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
                    <span className="inline-flex items-center gap-1"><I.Clock className="text-gray-500" /> {it.startTime}-{it.endTime}</span>
                    <span className="inline-flex items-center gap-1"><I.Book className="text-gray-500" /> {it.periodsPlanned} tiết</span>
                    {typeof it.wage === 'number' && it.wage > 0 && (
                      <span className="inline-flex items-center gap-1 text-gray-700">{Number(it.wage).toLocaleString('vi-VN')} đ</span>
                    )}
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ${
                    it.status === 'completed'
                      ? 'bg-emerald-100 text-emerald-700'
                      : it.status === 'cancelled'
                        ? 'bg-red-100 text-red-700'
                        : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  <I.Done />{it.status === 'completed' ? 'Đã chấm' : it.status === 'cancelled' ? 'Đã hủy' : 'Chưa chấm'}
                </span>
              </div>
              {!compact && <AttendanceInline item={it} onSubmit={submitAttendance} onCancel={askCancel} />}
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-2">
        <input
          type="date"
          className="rounded-full border border-white/70 bg-white/80 px-4 py-2 text-sm shadow-sm"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <button
          onClick={load}
          className="rounded-full border border-gray-200 bg-white/80 px-3 py-2 text-sm text-gray-600 shadow-sm transition hover:bg-gray-100"
        >
          Tải lại
        </button>
      </div>
      {error && <div className="mt-2 text-sm text-red-600">{error}</div>}
      {loading && <div className="mt-2 text-sm text-gray-600">Đang tải...</div>}
      {!loading && (
        <>
          {!compact && (
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/60 bg-white/80 p-3 shadow-sm backdrop-blur">
                <div className="text-xs uppercase tracking-wide text-gray-500">Hôm nay</div>
                <div className="text-lg font-semibold text-gray-900">{summary.total} ca</div>
                <div className="text-[11px] text-gray-500">Đã chấm: {summary.completed}  -  Đã hủy: {summary.cancelled}</div>
              </div>
              <div className="rounded-2xl border border-white/60 bg-white/80 p-3 shadow-sm backdrop-blur">
                <div className="text-xs uppercase tracking-wide text-gray-500">Tổng lương</div>
                <div className="text-lg font-semibold text-gray-900">{summary.wage.toLocaleString('vi-VN')} đ</div>
              </div>
            </div>
          )}
          <Group title="Ca sáng" data={groups.morning} />
          <Group title="Ca chiều" data={groups.afternoon} />
          <Group title="Ca tối" data={groups.evening} />
          {!compact && <LevelBar groups={groups} />}
        </>
      )}

      <AlertDialog
        open={!!pendingCancel}
        title="Hủy lịch dạy?"
        description={pendingCancel ? `Xác nhận hủy ca ${pendingCancel.startTime}-${pendingCancel.endTime} tại ${pendingCancel.location}.` : ''}
        confirmText="Hủy lịch"
        cancelText="Giữ lại"
        tone="danger"
        onCancel={() => setPendingCancel(null)}
        onConfirm={() => pendingCancel && confirmCancel(pendingCancel)}
      />
    </div>
  );
}

function AttendanceInline({ item, onSubmit, onCancel }: {
  item: Item;
  onSubmit: (item: Item, periodsTaught: number, dayRateOverride?: number) => Promise<void>;
  onCancel: (item: Item) => void;
}) {
  const [periods, setPeriods] = useState<number>(item.periodsTaught || item.periodsPlanned);
  const [override, setOverride] = useState<string>('');
  const [saving, setSaving] = useState(false);

  const defaultRate = item.dayRateOverride ?? item.baseRate ?? 0;
  const parsedOverride = Number(override);
  const overrideNumber = override === '' || Number.isNaN(parsedOverride) ? undefined : parsedOverride;
  const appliedRate = overrideNumber !== undefined ? overrideNumber : defaultRate;
  const disabled = item.status !== 'scheduled';

  return (
    <div className="mt-3 grid grid-cols-3 gap-2">
      <div>
        <label className="block text-xs text-gray-600">Số tiết dạy</label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="h-9 w-9 rounded-full border border-gray-200 bg-white text-lg leading-none"
            onClick={() => setPeriods((prev) => Math.max(0, prev - 1))}
            disabled={disabled}
          >
            -
          </button>
          <input
            type="number"
            min={0}
            className="w-full rounded-xl border border-gray-200 px-3 py-2"
            value={periods}
            onChange={(e) => setPeriods(Math.max(0, Number(e.target.value) || 0))}
            disabled={disabled}
          />
          <button
            type="button"
            className="h-9 w-9 rounded-full border border-gray-200 bg-white text-lg leading-none"
            onClick={() => setPeriods((prev) => prev + 1)}
            disabled={disabled}
          >
            +
          </button>
        </div>
      </div>
      <div>
        <label className="block text-xs text-gray-600">Đơn giá/tiết (tùy chọn)</label>
        <input
          type="number"
          min={0}
          className="w-full rounded-xl border border-gray-200 px-3 py-2"
          value={override}
          onChange={(e) => setOverride(e.target.value)}
          placeholder={`vd ${defaultRate.toLocaleString('vi-VN')}`}
          disabled={disabled}
        />
        <p className="mt-1 text-[11px] text-gray-500">
          Mặc định: {defaultRate.toLocaleString('vi-VN')} đ/tiết · Áp dụng: {appliedRate.toLocaleString('vi-VN')} đ/tiết · Tạm tính: {(appliedRate * periods).toLocaleString('vi-VN')} đ
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <button
          disabled={disabled || saving}
          onClick={async () => {
            setSaving(true);
            try {
              await onSubmit(item, periods, overrideNumber);
            } finally {
              setSaving(false);
            }
          }}
          className="h-10 rounded-xl bg-brand-600 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {item.status === 'completed' ? 'Đã chấm' : item.status === 'cancelled' ? 'Đã hủy' : saving ? 'Đang lưu...' : 'Chấm công'}
        </button>
        <button
          disabled={disabled || saving}
          onClick={() => onCancel(item)}
          className="h-10 rounded-xl border border-red-200 bg-red-50 text-sm font-semibold text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Hủy lịch
        </button>
      </div>
    </div>
  );
}

function LevelBar({ groups }: { groups: Record<'morning' | 'afternoon' | 'evening', Item[]> }) {
  const filled = (groups.morning.length > 0 ? 1 : 0) + (groups.afternoon.length > 0 ? 1 : 0) + (groups.evening.length > 0 ? 1 : 0);
  const seg = (idx: number) => (
    <div key={idx} className={`h-1.5 rounded-full ${filled >= idx ? 'bg-brand-600' : 'bg-gray-200'}`} />
  );
  return (
    <div className="mt-3 grid grid-cols-3 gap-1">
      {seg(1)}{seg(2)}{seg(3)}
    </div>
  );
}

