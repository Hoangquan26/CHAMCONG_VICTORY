import { NextRequest, NextResponse } from 'next/server';
import { getSheetsClient, resolveMonthSheetTitleForRead } from '@/lib/sheets';

const SPREADSHEET_ID = process.env.GOOGLE_SHEETS_SPREADSHEET_ID as string;

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const month = searchParams.get('month'); // YYYY-MM
    if (!month) return NextResponse.json({ error: 'Thiếu tham số month' }, { status: 400 });
    const sheets = await getSheetsClient();
    const sheetTitle = await resolveMonthSheetTitleForRead(sheets, SPREADSHEET_ID, `${month}-01`);
    const res = await sheets.spreadsheets.values.get({ spreadsheetId: SPREADSHEET_ID, range: `${sheetTitle}!A2:Q10000` });
    const values: any[][] = res.data.values || [];
    const items = values.map((r) => ({
      id: r[0],
      date: r[3],
      location: r[2],
      startTime: r[5],
      endTime: r[6],
      periodsTaught: Number(r[8] ?? 0),
      wage: Number(r[11] ?? 0),
      status: r[12] ?? 'scheduled',
    }));
    return NextResponse.json({ items });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
