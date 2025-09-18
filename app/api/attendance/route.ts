import { NextRequest, NextResponse } from 'next/server';
import { getSheetsClient, updateAttendance } from '@/lib/sheets';

const SPREADSHEET_ID = process.env.GOOGLE_SHEETS_SPREADSHEET_ID as string;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, date, periodsTaught, dayRateOverride } = body as {
      id: string;
      date: string; // YYYY-MM-DD
      periodsTaught: number;
      dayRateOverride?: number;
    };
    if (!id || !date) return NextResponse.json({ error: 'Thiếu id hoặc date' }, { status: 400 });
    const sheets = await getSheetsClient();
    const result = await updateAttendance(sheets, SPREADSHEET_ID, date, id, periodsTaught, dayRateOverride);
    return NextResponse.json({ ok: true, result });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

