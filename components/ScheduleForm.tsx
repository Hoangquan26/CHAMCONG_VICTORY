"use client";

import React, { useEffect, useMemo, useState } from 'react';
import WeekdayPicker from '@/components/WeekdayPicker';
import { ScheduleInput } from '@/lib/types';
import { I } from '@/components/icons';
import { useToast } from '@/components/ui/ToastProvider';
import { AlertDialog } from '@/components/ui/AlertDialog';

type Recurrence = NonNullable<ScheduleInput['recurrence']>;

const initialForm = (): ScheduleInput => ({
  teacherName: 'Tôi',
  location: 'Victory',
  date: new Date().toISOString().slice(0, 10),
  startTime: '08:00',
  endTime: '10:00',
  periodsPlanned: 2,
  baseRate: 60000,
  notes: '',
  recurrence: { type: 'none' },
});

const recurrenceOptions: Array<{ value: Recurrence['type']; label: string }> = [
  { value: 'none', label: 'Không lặp' },
  { value: 'daily', label: 'Hằng ngày' },
  { value: 'weekly', label: 'Hằng tuần' },
];

function cleanupRecurrence(rec?: Partial<Recurrence> & { type?: Recurrence['type'] }): Recurrence | undefined {
  if (!rec) return undefined;
  const type = rec.type ?? 'none';
  const next: Recurrence = { type };
  if (type !== 'none') {
    const interval = rec.interval && rec.interval >= 1 ? Math.floor(rec.interval) : undefined;
    if (interval) next.interval = interval;
    if (rec.until) next.until = rec.until;
    if (type === 'weekly' && rec.byWeekday && rec.byWeekday.length) {
      next.byWeekday = Array.from(new Set(rec.byWeekday)).sort();
    }
  }
  return next;
}

export default function ScheduleForm() {
  const [form, setForm] = useState<ScheduleInput>(initialForm());
  const [locations, setLocations] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [conflicts, setConflicts] = useState<
    { id: string; location: string; startTime: string; endTime: string; status: string; notes?: string }[]
  >([]);
  const [checking, setChecking] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const { push } = useToast();

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/locations');
        const data = await res.json();
        if (res.ok && Array.isArray(data.items)) setLocations(data.items);
      } catch (e) {
        // ignore
      }
    })();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const t = setTimeout(async () => {
      if (!form.date || !form.startTime || !form.endTime) return;
      setChecking(true);
      try {
        const url = new URL('/api/schedules/conflicts', window.location.origin);
        url.searchParams.set('date', form.date);
        url.searchParams.set('start', form.startTime);
        url.searchParams.set('end', form.endTime);
        if (form.location) url.searchParams.set('location', form.location);
        const res = await fetch(url.toString(), { signal: controller.signal });
        const data = await res.json();
        if (res.ok && Array.isArray(data.items)) setConflicts(data.items);
      } catch (e) {
        // ignore
      } finally {
        setChecking(false);
      }
    }, 300);
    return () => { controller.abort(); clearTimeout(t); };
  }, [form.date, form.startTime, form.endTime, form.location]);

  const currentRecurrence = useMemo(
    () => cleanupRecurrence(form.recurrence) ?? { type: 'none' },
    [form.recurrence],
  );

  const updateRecurrence = (updater: (prev: Recurrence | undefined) => Recurrence | undefined) => {
    setForm((prev) => ({ ...prev, recurrence: updater(prev.recurrence) }));
  };

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (conflicts.length > 0) { setConfirmOpen(true); return; }
    await doSubmit();
  }

  async function doSubmit() {
    setSubmitting(true);
    try {
      const date = form.date?.trim();
      const startTime = form.startTime?.trim();
      const endTime = form.endTime?.trim();
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      const timeRegex = /^\d{2}:\d{2}$/;
      if (!date || !dateRegex.test(date)) throw new Error('Ngày không hợp lệ (YYYY-MM-DD)');
      const norm = (v: string) => {
        const [h = '', m = ''] = v.split(':');
        const out = `${h.padStart(2, '0')}:${m.padStart(2, '0')}`;
        if (!timeRegex.test(out)) throw new Error('Giờ không hợp lệ (HH:MM)');
        return out;
      };
      const s = norm(startTime);
      const e = norm(endTime);
      if (e <= s) throw new Error('Giờ kết thúc phải lớn hơn giờ bắt đầu');

      const payload: ScheduleInput = {
        ...form,
        teacherName: 'Tôi',
        date,
        startTime: s,
        endTime: e,
        baseRate: Math.max(0, Number(form.baseRate || 0)),
        periodsPlanned: Math.max(1, Number(form.periodsPlanned || 1)),
        recurrence: cleanupRecurrence(form.recurrence),
      };

      const res = await fetch('/api/schedules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Không thể tạo lịch');
      push({ intent: 'success', title: 'Đã tạo lịch', description: `Đã tạo ${data.created} lịch mới` });
      setForm(initialForm());
      setConflicts([]);
    } catch (error: any) {
      push({ intent: 'error', title: 'Không thể tạo lịch', description: error?.message });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-4 rounded-2xl border border-white/70 bg-white/70 p-4 shadow-sm backdrop-blur">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="flex items-center gap-1 text-sm font-medium text-gray-700"><I.Map /> Địa điểm</label>
            <input
              list="locations"
              placeholder="Nhập hoặc chọn..."
              className="mt-1 w-full min-w-0 rounded-xl border border-gray-200 bg-white px-3 py-2"
              value={form.location}
              onChange={(e) => setForm((prev) => ({ ...prev, location: e.target.value }))}
              required
            />
            <datalist id="locations">
              {locations.map((l) => (<option key={l} value={l} />))}
            </datalist>
          </div>
          <div>
            <label className="flex items-center gap-1 text-sm font-medium text-gray-700"><I.Clock /> Ngày</label>
            <input
              type="date"
              className="mt-1 w-full min-w-0 rounded-xl border border-gray-200 bg-white px-3 py-2"
              value={form.date}
              onChange={(e) => setForm((prev) => ({ ...prev, date: e.target.value }))}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-gray-700">Bắt đầu</label>
            <input
              type="time"
              className="mt-1 w-full min-w-0 rounded-xl border border-gray-200 bg-white px-3 py-2"
              value={form.startTime}
              onChange={(e) => setForm((prev) => ({ ...prev, startTime: e.target.value }))}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Kết thúc</label>
            <input
              type="time"
              className="mt-1 w-full min-w-0 rounded-xl border border-gray-200 bg-white px-3 py-2"
              value={form.endTime}
              onChange={(e) => setForm((prev) => ({ ...prev, endTime: e.target.value }))}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-gray-700">Số tiết dự kiến</label>
            <input
              type="number"
              min={1}
              className="mt-1 w-full min-w-0 rounded-xl border border-gray-200 bg-white px-3 py-2"
              value={form.periodsPlanned}
              onChange={(e) => setForm((prev) => ({ ...prev, periodsPlanned: Math.max(1, Number(e.target.value) || 1) }))}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Đơn giá/tiết (đ)</label>
            <input
              type="number"
              min={0}
              className="mt-1 w-full min-w-0 rounded-xl border border-gray-200 bg-white px-3 py-2"
              value={form.baseRate}
              onChange={(e) => setForm((prev) => ({ ...prev, baseRate: Math.max(0, Number(e.target.value) || 0) }))}
              required
            />
            <p className="mt-1 text-xs text-gray-500">Sử dụng làm đơn giá mặc định mỗi khi chấm công.</p>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Ghi chú</label>
          <input
            className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2"
            value={form.notes ?? ''}
            onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
          />
        </div>
      </div>

      <fieldset className="space-y-3 rounded-2xl border border-white/70 bg-white/70 p-4 shadow-sm backdrop-blur">
        <legend className="text-sm font-semibold text-gray-800">Lặp lại</legend>
        <div className="flex gap-2">
          {recurrenceOptions.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              onClick={() => updateRecurrence(() => cleanupRecurrence({ type: value }))}
              className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
                currentRecurrence.type === value ? 'bg-brand-600 text-white' : 'bg-gray-100 text-gray-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {currentRecurrence.type !== 'none' && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700">Khoảng lặp (mỗi n)</label>
              <input
                type="number"
                min={1}
                className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2"
                value={currentRecurrence.interval ?? 1}
                onChange={(e) => updateRecurrence((prev) => {
                  const base = { ...(prev ?? { type: currentRecurrence.type }) } as Partial<Recurrence> & { type?: Recurrence['type'] };
                  const raw = e.target.value;
                  if (raw === '') delete base.interval;
                  else base.interval = Math.max(1, Number(raw));
                  return cleanupRecurrence(base);
                })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Đến ngày</label>
              <input
                type="date"
                className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2"
                value={currentRecurrence.until ?? ''}
                onChange={(e) => updateRecurrence((prev) => {
                  const base = { ...(prev ?? { type: currentRecurrence.type }) } as Partial<Recurrence> & { type?: Recurrence['type'] };
                  if (e.target.value) base.until = e.target.value; else delete base.until;
                  return cleanupRecurrence(base);
                })}
              />
            </div>
          </div>
        )}

        {currentRecurrence.type === 'weekly' && (
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Chọn các thứ</label>
            <WeekdayPicker value={currentRecurrence.byWeekday} onChange={(days) => updateRecurrence(() => cleanupRecurrence({ type: 'weekly', byWeekday: days }))} />
          </div>
        )}
      </fieldset>

      {checking && <div className="text-xs text-gray-500">Đang kiểm tra lịch trùng...</div>}
      {conflicts.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          <div className="flex items-center gap-2 font-medium"><I.Warn className="text-amber-500" /> Phát hiện {conflicts.length} lịch trùng</div>
          <ul className="mt-2 space-y-1">
            {conflicts.map((c) => (
              <li key={c.id} className="flex items-center justify-between">
                <span>{c.location} · {c.startTime}-{c.endTime}</span>
                <span className={`text-xs ${c.status === 'completed' ? 'text-emerald-700' : c.status === 'cancelled' ? 'text-red-600' : 'text-amber-700'}`}>
                  {c.status === 'completed' ? 'Đã chấm' : c.status === 'cancelled' ? 'Đã hủy' : 'Chưa chấm'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting ? 'Đang tạo...' : 'Tạo lịch'}
      </button>

      <AlertDialog
        open={confirmOpen}
        title="Lịch trùng giờ"
        description={`Có ${conflicts.length} lịch trùng thời gian. Bạn có muốn tạo tiếp?`}
        confirmText="Vẫn tạo"
        cancelText="Xem lại"
        tone="danger"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={async () => { setConfirmOpen(false); await doSubmit(); }}
      />
    </form>
  );
}
