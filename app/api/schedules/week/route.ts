import { NextRequest, NextResponse } from 'next/server';
import { getSheetsClient, listRangeSchedules } from '@/lib/sheets';

const SPREADSHEET_ID = process.env.GOOGLE_SHEETS_SPREADSHEET_ID as string;

function addDaysStr(ymd: string, n: number) {
  const d = new Date(ymd + 'T00:00:00');
  d.setDate(d.getDate() + n);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const start = searchParams.get('start');
    const days = Number(searchParams.get('days') || '7');
    if (!start) return NextResponse.json({ error: 'Thiếu tham số start' }, { status: 400 });
    const end = addDaysStr(start, days - 1);
    const sheets = await getSheetsClient();
    const rows = await listRangeSchedules(sheets, SPREADSHEET_ID, start, end);
    return NextResponse.json({ items: rows });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

