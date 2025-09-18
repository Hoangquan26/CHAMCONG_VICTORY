import { NextRequest, NextResponse } from 'next/server';
import { getSheetsClient, listDaySchedules } from '@/lib/sheets';

const SPREADSHEET_ID = process.env.GOOGLE_SHEETS_SPREADSHEET_ID as string;

function toMinutes(hm: string) {
  const [h, m] = hm.split(':').map(Number);
  return h * 60 + (m || 0);
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const date = searchParams.get('date') || '';
    const start = searchParams.get('start') || '';
    const end = searchParams.get('end') || '';
    const location = searchParams.get('location') || '';
    if (!date || !start || !end) return NextResponse.json({ error: 'Thiếu tham số' }, { status: 400 });
    const sMin = toMinutes(start);
    const eMin = toMinutes(end);
    if (eMin <= sMin) return NextResponse.json({ error: 'Khoảng thời gian không hợp lệ' }, { status: 400 });

    const sheets = await getSheetsClient();
    const { rows } = await listDaySchedules(sheets, SPREADSHEET_ID, date);
    const conflicts = rows.filter((r) => {
      const rs = toMinutes(r.startTime);
      const re = toMinutes(r.endTime);
      const overlap = !(eMin <= rs || sMin >= re);
      const sameLoc = location ? (r.location === location) : true;
      return overlap && sameLoc;
    }).map((r) => ({ id: r.id, location: r.location, startTime: r.startTime, endTime: r.endTime, status: r.status, notes: r.notes }));
    return NextResponse.json({ items: conflicts });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

