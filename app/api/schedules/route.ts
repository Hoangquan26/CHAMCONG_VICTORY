import { NextRequest, NextResponse } from 'next/server';
import { addDays, eachDayOfInterval, format, isBefore, isSameDay, parseISO } from 'date-fns';
import { z } from 'zod';
import { getSheetsClient, ensureMonthSheet, appendRows, newRowId, scheduleToRow, weekdayLabel } from '@/lib/sheets';
import { ScheduleInput } from '@/lib/types';

const SPREADSHEET_ID = process.env.GOOGLE_SHEETS_SPREADSHEET_ID as string;

const ymdRegex = /^\d{4}-\d{2}-\d{2}$/;
const hmRegex = /^\d{2}:\d{2}$/;

const recurrenceSchema = z.object({
  type: z.enum(['none', 'daily', 'weekly']).default('none'),
  interval: z.coerce.number().int().min(1).optional(),
  byWeekday: z.array(z.number().int().min(0).max(6)).optional(),
  until: z.string().regex(ymdRegex).optional(),
  count: z.coerce.number().int().min(1).max(366).optional(),
}).partial();

const scheduleSchema = z.object({
  teacherName: z.string().optional(),
  location: z.string().min(1),
  date: z.string().regex(ymdRegex),
  startTime: z.string().regex(hmRegex),
  endTime: z.string().regex(hmRegex),
  periodsPlanned: z.coerce.number().int().min(1),
  baseRate: z.coerce.number().min(0),
  notes: z.string().optional(),
  recurrence: recurrenceSchema.optional(),
}) satisfies z.ZodType<ScheduleInput>;

function expandRecurrence(input: ScheduleInput): string[] {
  const start = parseISO(input.date);
  if (!input.recurrence || input.recurrence.type === 'none') return [format(start, 'yyyy-MM-dd')];

  const until = input.recurrence.until ? parseISO(input.recurrence.until) : addDays(start, 90);
  const interval = input.recurrence.interval ?? 1;

  if (input.recurrence.type === 'daily') {
    return eachDayOfInterval({ start, end: until })
      .filter((d, idx) => idx % interval === 0)
      .map((d) => format(d, 'yyyy-MM-dd'));
  }

  // weekly
  const days = input.recurrence.byWeekday && input.recurrence.byWeekday.length > 0
    ? input.recurrence.byWeekday
    : [start.getDay()];

  const result: string[] = [];
  let cursor = start;
  while (!isBefore(until, cursor)) {
    days.forEach((dow) => {
      const d = addDays(cursor, ((dow - cursor.getDay()) + 7) % 7);
      if ((isBefore(d, start) && !isSameDay(d, start)) || isBefore(until, d)) return;
      result.push(format(d, 'yyyy-MM-dd'));
    });
    cursor = addDays(cursor, 7 * interval);
  }
  // unique & sorted
  return Array.from(new Set(result)).sort();
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const date = searchParams.get('date');
    if (!date) return NextResponse.json({ error: 'Missing query parameter: date' }, { status: 400 });
    const sheets = await getSheetsClient();
    const { listDaySchedules } = await import('@/lib/sheets');
    const { rows } = await listDaySchedules(sheets, SPREADSHEET_ID, date);
    return NextResponse.json({ items: rows });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!SPREADSHEET_ID) throw new Error('Missing GOOGLE_SHEETS_SPREADSHEET_ID');
    const payload = await req.json();
    const parsed = scheduleSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Dữ liệu không hợp lệ', issues: parsed.error.format() }, { status: 400 });
    }
    const input = parsed.data as ScheduleInput;
    const teacherName = (input.teacherName || '').trim() || 'Tôi';
    const toMinutes = (hm: string) => {
      const [h, m] = hm.split(':').map(Number);
      return h * 60 + (m || 0);
    };
    if (toMinutes(input.endTime) <= toMinutes(input.startTime)) {
      return NextResponse.json({ error: 'End time must be greater than start time' }, { status: 400 });
    }

    const dates = expandRecurrence(input);
    const sheets = await getSheetsClient();

    // group by month sheet
    const bySheet: Record<string, ReturnType<typeof scheduleToRow>[]> = {} as any;
    for (const d of dates) {
      const sheetTitle = await ensureMonthSheet(sheets, SPREADSHEET_ID, d);
      const row = scheduleToRow({
        id: newRowId(),
        teacherName,
        location: input.location,
        date: d,
        weekday: weekdayLabel(new Date(d)),
        startTime: input.startTime,
        endTime: input.endTime,
        periodsPlanned: input.periodsPlanned,
        periodsTaught: 0,
        baseRate: Math.max(0, Number(input.baseRate)),
        dayRateOverride: undefined,
        attendanceAt: undefined,
        notes: input.notes,
      });
      if (!bySheet[sheetTitle]) bySheet[sheetTitle] = [] as any;
      bySheet[sheetTitle].push(row);
    }

    for (const [sheetTitle, rows] of Object.entries(bySheet)) {
      await appendRows(sheets, SPREADSHEET_ID, sheetTitle, rows);
    }

    return NextResponse.json({ created: dates.length });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
