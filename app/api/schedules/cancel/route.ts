import { NextRequest, NextResponse } from 'next/server';
import { getSheetsClient, findRowInMonthById } from '@/lib/sheets';

const SPREADSHEET_ID = process.env.GOOGLE_SHEETS_SPREADSHEET_ID as string;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, date, reason } = body as { id: string; date: string; reason?: string };
    if (!id || !date) return NextResponse.json({ error: 'Thiếu id hoặc date' }, { status: 400 });
    const sheets = await getSheetsClient();
    const located = await findRowInMonthById(sheets, SPREADSHEET_ID, date, id);
    if (!located) return NextResponse.json({ error: 'Không tìm thấy lịch' }, { status: 404 });
    const { sheetTitle, rowIndex, existing } = located;
    const nowIso = new Date().toISOString();
    const updatedRow = [
      existing[0], // id
      existing[1], // teacherName
      existing[2], // location
      existing[3], // date
      existing[4], // weekday
      existing[5], // startTime
      existing[6], // endTime
      Number(existing[7] ?? 0), // periodsPlanned
      Number(existing[8] ?? 0), // periodsTaught
      Number(existing[9] ?? 0), // baseRate
      existing[10] ?? '', // dayRateOverride
      0, // wage sau khi hủy
      'cancelled', // status
      existing[13] ?? '', // attendanceAt
      reason ? `${existing[14] ? existing[14] + ' | ' : ''}Hủy: ${reason}` : existing[14] ?? '', // notes
      existing[15] ?? nowIso, // createdAt
      nowIso, // updatedAt
    ];
    const sheetRowNumber = rowIndex + 2;
    const range = `${sheetTitle}!A${sheetRowNumber}:Q${sheetRowNumber}`;
    await sheets.spreadsheets.values.update({ spreadsheetId: SPREADSHEET_ID, range, valueInputOption: 'RAW', requestBody: { values: [updatedRow] } });
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
