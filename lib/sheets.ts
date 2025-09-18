// Utilities to work with Google Sheets API
// This file assumes env vars are provided for service account auth
// GOOGLE_SHEETS_SPREADSHEET_ID, GOOGLE_SA_EMAIL, GOOGLE_SA_PRIVATE_KEY

import { google } from 'googleapis';
import { ScheduleRow } from './types';
import { format } from 'date-fns';

function getAuth() {
  const email = process.env.GOOGLE_SA_EMAIL;
  let key = process.env.GOOGLE_SA_PRIVATE_KEY;
  if (!email || !key) throw new Error('Missing Google service account env vars');
  // Handle escaped newlines in private key
  key = key.replace(/\\n/g, '\n');
  const scopes = ['https://www.googleapis.com/auth/spreadsheets'];
  return new google.auth.JWT(email, undefined, key, scopes);
}

export async function getSheetsClient() {
  const auth = getAuth();
  const sheets = google.sheets({ version: 'v4', auth });
  return sheets;
}

export function monthSheetName(dateStr: string) {
  // e.g., 2025-09 -> Chấm công 2025-09
  return `Chấm công ${dateStr.slice(0, 7)}`;
}

function legacyMonthSheetName(dateStr: string) {
  // legacy plain: 2025-09
  return dateStr.slice(0, 7);
}

async function getSpreadsheetMeta(sheets: any, spreadsheetId: string) {
  return await sheets.spreadsheets.get({ spreadsheetId });
}

function normalizeNumber(value: unknown): number {
  if (value === '' || value === undefined || value === null || value === 'null') return 0;
  const num = Number(value);
  return Number.isNaN(num) ? 0 : num;
}

function normalizeOptionalNumber(value: unknown): number | undefined {
  if (value === '' || value === undefined || value === null || value === 'null') return undefined;
  const num = Number(value);
  return Number.isNaN(num) ? undefined : num;
}

function rowToScheduleRow(row: any[]): ScheduleRow {
  return {
    id: row[0],
    teacherName: row[1],
    location: row[2],
    date: row[3],
    weekday: row[4],
    startTime: row[5],
    endTime: row[6],
    periodsPlanned: normalizeNumber(row[7]),
    periodsTaught: normalizeNumber(row[8]),
    baseRate: normalizeNumber(row[9]),
    dayRateOverride: normalizeOptionalNumber(row[10]),
    wage: normalizeNumber(row[11]),
    status: (row[12] ?? 'scheduled') as ScheduleRow['status'],
    attendanceAt: row[13] || undefined,
    notes: row[14] || undefined,
    createdAt: row[15],
    updatedAt: row[16],
  };
}

function pickExistingMonthTitles(meta: any, dateStr: string): string[] {
  const newTitle = monthSheetName(dateStr);
  const oldTitle = legacyMonthSheetName(dateStr);
  const titles = (meta.data.sheets || []).map((s: any) => s.properties?.title);
  const exist: string[] = [];
  if (titles.includes(newTitle)) exist.push(newTitle);
  if (titles.includes(oldTitle)) exist.push(oldTitle);
  return exist;
}

export async function ensureMonthSheet(sheets: any, spreadsheetId: string, dateStr: string) {
  const sheetTitle = monthSheetName(dateStr);
  const meta = await sheets.spreadsheets.get({ spreadsheetId });
  const exists = meta.data.sheets?.some((s: any) => s.properties?.title === sheetTitle);
  if (!exists) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: [
          { addSheet: { properties: { title: sheetTitle, gridProperties: { frozenRowCount: 1 } } } },
        ],
      },
    });
    const headersVi = [
      'Mã',
      'Người dạy',
      'Địa điểm',
      'Ngày',
      'Thứ',
      'Bắt đầu',
      'Kết thúc',
      'Tiết dự kiến',
      'Tiết dạy',
      'Lương cơ bản',
      'Lương ngày (tùy chọn)',
      'Lương',
      'Trạng thái',
      'Chấm công lúc',
      'Ghi chú',
      'Tạo lúc',
      'Cập nhật lúc',
    ];
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `${sheetTitle}!A1:Q1`,
      valueInputOption: 'RAW',
      requestBody: { values: [headersVi] },
    });

    // Style header, freeze, auto-resize, number formats, date/time formats
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: [
          // Bold header + background
          {
            repeatCell: {
              range: { sheetId: (await sheetIdByTitle(sheets, spreadsheetId, sheetTitle)), startRowIndex: 0, endRowIndex: 1, startColumnIndex: 0, endColumnIndex: 17 },
              cell: {
                userEnteredFormat: {
                  textFormat: { bold: true },
                  backgroundColor: { red: 0.93, green: 0.97, blue: 1.0 },
                  horizontalAlignment: 'CENTER',
                },
              },
              fields: 'userEnteredFormat(textFormat,backgroundColor,horizontalAlignment)'
            }
          },
          // Auto-resize columns
          { autoResizeDimensions: { dimensions: { sheetId: (await sheetIdByTitle(sheets, spreadsheetId, sheetTitle)), dimension: 'COLUMNS', startIndex: 0, endIndex: 17 } } },
          // Date format for column D (index 3)
          { repeatCell: { range: { sheetId: (await sheetIdByTitle(sheets, spreadsheetId, sheetTitle)), startRowIndex: 1, startColumnIndex: 3, endColumnIndex: 4 }, cell: { userEnteredFormat: { numberFormat: { type: 'DATE', pattern: 'yyyy-MM-dd' } } }, fields: 'userEnteredFormat.numberFormat' } },
          // Time format for columns F,G (index 5,6)
          { repeatCell: { range: { sheetId: (await sheetIdByTitle(sheets, spreadsheetId, sheetTitle)), startRowIndex: 1, startColumnIndex: 5, endColumnIndex: 7 }, cell: { userEnteredFormat: { numberFormat: { type: 'TIME', pattern: 'HH:mm' } } }, fields: 'userEnteredFormat.numberFormat' } },
          // Currency-like format for J,K,L (index 9..12)
          { repeatCell: { range: { sheetId: (await sheetIdByTitle(sheets, spreadsheetId, sheetTitle)), startRowIndex: 1, startColumnIndex: 9, endColumnIndex: 12 }, cell: { userEnteredFormat: { numberFormat: { type: 'NUMBER', pattern: '#,##0" đ"' } } }, fields: 'userEnteredFormat.numberFormat' } },
        ],
      },
    });
  }
  return sheetTitle;
}

async function sheetIdByTitle(sheets: any, spreadsheetId: string, title: string): Promise<number> {
  const meta = await sheets.spreadsheets.get({ spreadsheetId });
  const found = meta.data.sheets?.find((s: any) => s.properties?.title === title);
  if (!found) throw new Error('Không tìm thấy sheet: ' + title);
  return found.properties.sheetId as number;
}

export async function appendRows(
  sheets: any,
  spreadsheetId: string,
  sheetTitle: string,
  rows: ScheduleRow[],
) {
  const values = rows.map((r) => [
    r.id,
    r.teacherName,
    r.location,
    r.date,
    r.weekday,
    r.startTime,
    r.endTime,
    r.periodsPlanned,
    r.periodsTaught,
    r.baseRate,
    r.dayRateOverride ?? '',
    r.wage,
    r.status,
    r.attendanceAt ?? '',
    r.notes ?? '',
    r.createdAt,
    r.updatedAt,
  ]);

  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: `${sheetTitle}!A1`,
    valueInputOption: 'RAW',
    requestBody: { values },
  });
}

// Locations helpers (stored in a separate sheet named "Locations")
export async function ensureLocationsSheet(sheets: any, spreadsheetId: string) {
  const meta = await sheets.spreadsheets.get({ spreadsheetId });
  const exists = meta.data.sheets?.some((s: any) => s.properties?.title === 'Locations');
  if (exists) return 'Locations';
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: { requests: [{ addSheet: { properties: { title: 'Locations' } } }] },
  });
  const headers = ['name'];
  const defaults = [
    ['Victory'],
    ['MN Nga Sơn'],
  ];
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `Locations!A1:A1`,
    valueInputOption: 'RAW',
    requestBody: { values: [headers] },
  });
  if (defaults.length) {
    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: `Locations!A1`,
      valueInputOption: 'RAW',
      requestBody: { values: defaults },
    });
  }
  return 'Locations';
}

export async function listLocations(sheets: any, spreadsheetId: string): Promise<string[]> {
  await ensureLocationsSheet(sheets, spreadsheetId);
  const res = await sheets.spreadsheets.values.get({ spreadsheetId, range: 'Locations!A2:A1000' });
  const rows: any[][] = res.data.values || [];
  const names = rows.map((r) => (r[0] || '').toString().trim()).filter(Boolean);
  // unique
  return Array.from(new Set(names));
}

export async function listDaySchedules(
  sheets: any,
  spreadsheetId: string,
  dateStr: string,
): Promise<{ rows: ScheduleRow[]; sheetTitle: string; raw: any[][] }> {
  // Prefer new VN sheet, fallback legacy; if none exists, create new VN
  const meta = await getSpreadsheetMeta(sheets, spreadsheetId);
  const candidates = pickExistingMonthTitles(meta, dateStr);
  let sheetTitle = candidates[0];
  if (!sheetTitle) {
    sheetTitle = await ensureMonthSheet(sheets, spreadsheetId, dateStr);
  }

  // If both new and legacy exist, read from both
  const titlesToRead = candidates.length > 0 ? candidates : [sheetTitle];
  const all: any[][] = [];
  for (const title of titlesToRead) {
    const res = await sheets.spreadsheets.values.get({ spreadsheetId, range: `${title}!A2:Q10000` });
    const vals: any[][] = res.data.values || [];
    all.push(...vals);
  }
  const filtered = all.filter((r) => r[3] === dateStr);
  const rows: ScheduleRow[] = filtered.map(rowToScheduleRow);
  return { rows, sheetTitle, raw: all };
}

export async function listRangeSchedules(
  sheets: any,
  spreadsheetId: string,
  startDate: string,
  endDate: string,
): Promise<ScheduleRow[]> {
  const startMonth = startDate.slice(0, 7);
  const endMonth = endDate.slice(0, 7);
  const months = startMonth === endMonth ? [startMonth] : [startMonth, endMonth];
  const meta = await getSpreadsheetMeta(sheets, spreadsheetId);
  const allRows: any[][] = [];
  for (const m of months) {
    const dateForSheet = `${m}-01`;
    const titles = pickExistingMonthTitles(meta, dateForSheet);
    if (titles.length === 0) {
      // do not force-create on read; skip if not exists
      continue;
    }
    for (const t of titles) {
      const res = await sheets.spreadsheets.values.get({ spreadsheetId, range: `${t}!A2:Q10000` });
      const values: any[][] = res.data.values || [];
      allRows.push(...values);
    }
  }
  const rows: ScheduleRow[] = allRows
    .filter((r) => {
      const d = r[3];
      return d && d >= startDate && d <= endDate;
    })
    .map(rowToScheduleRow);
  // Sort by date then time
  rows.sort((a, b) => (a.date === b.date ? a.startTime.localeCompare(b.startTime) : a.date.localeCompare(b.date)));
  return rows;
}

export async function updateAttendance(
  sheets: any,
  spreadsheetId: string,
  dateStr: string,
  id: string,
  periodsTaught: number,
  dayRateOverride?: number,
) {
  const located = await findRowInMonthById(sheets, spreadsheetId, dateStr, id);
  if (!located) throw new Error('Không tìm thấy lịch với id đã cho');
  const { sheetTitle, rowIndex, existing } = located; // rowIndex is 0-based for A2
  const sheetRowNumber = rowIndex + 2; // header is at row 1
  const baseRate = Number(existing[9] ?? 0);
  const effectiveRate = (dayRateOverride !== undefined && dayRateOverride !== null)
    ? Number(dayRateOverride)
    : (existing[10] ? Number(existing[10]) : baseRate);
  const wage = Number(effectiveRate) * Number(periodsTaught || 0); // lương theo tiết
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
    periodsTaught, // periodsTaught
    baseRate, // baseRate
    (dayRateOverride !== undefined && dayRateOverride !== null)
      ? Number(dayRateOverride)
      : (existing[10] && existing[10] !== 'null' ? Number(existing[10]) : ''), // dayRateOverride
    wage, // wage
    'completed', // status
    nowIso, // attendanceAt
    existing[14] ?? '', // notes
    existing[15] ?? nowIso, // createdAt
    nowIso, // updatedAt
  ];

  const range = `${sheetTitle}!A${sheetRowNumber}:Q${sheetRowNumber}`;
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range,
    valueInputOption: 'RAW',
    requestBody: { values: [updatedRow] },
  });

  return { id, wage };
}

export function newRowId() {
  // Node 18+ has crypto.randomUUID
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const g: any = globalThis as any;
  if (g.crypto?.randomUUID) return g.crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function scheduleToRow(partial: Omit<ScheduleRow, 'createdAt' | 'updatedAt' | 'wage' | 'status'>): ScheduleRow {
  const now = new Date().toISOString();
  return {
    ...partial,
    baseRate: Number(partial.baseRate ?? 0),
    wage: 0,
    status: 'scheduled',
    createdAt: now,
    updatedAt: now,
  };
}

export function weekdayLabel(date: Date) {
  return format(date, 'EEE');
}

// Resolve sheet title for a given date (month), prefer VN title, then legacy, else create VN
export async function resolveMonthSheetTitleForRead(
  sheets: any,
  spreadsheetId: string,
  dateStr: string,
): Promise<string> {
  const meta = await getSpreadsheetMeta(sheets, spreadsheetId);
  const candidates = pickExistingMonthTitles(meta, dateStr);
  if (candidates.length > 0) return candidates[0];
  return await ensureMonthSheet(sheets, spreadsheetId, dateStr);
}

export async function findRowInMonthById(
  sheets: any,
  spreadsheetId: string,
  dateStr: string,
  id: string,
): Promise<{ sheetTitle: string; rowIndex: number; existing: any[] } | null> {
  const meta = await getSpreadsheetMeta(sheets, spreadsheetId);
  const candidates = pickExistingMonthTitles(meta, dateStr);
  if (candidates.length === 0) return null;
  for (const title of candidates) {
    const res = await sheets.spreadsheets.values.get({ spreadsheetId, range: `${title}!A2:Q10000` });
    const values: any[][] = res.data.values || [];
    for (let i = 0; i < values.length; i++) {
      const row = values[i];
      if (row[0] === id) return { sheetTitle: title, rowIndex: i, existing: row };
    }
  }
  return null;
}
