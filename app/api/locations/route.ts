import { NextRequest, NextResponse } from 'next/server';
import { getSheetsClient, listLocations } from '@/lib/sheets';

const SPREADSHEET_ID = process.env.GOOGLE_SHEETS_SPREADSHEET_ID as string;

export async function GET(_req: NextRequest) {
  try {
    const sheets = await getSheetsClient();
    const items = await listLocations(sheets, SPREADSHEET_ID);
    return NextResponse.json({ items });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

