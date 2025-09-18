## Victory GV - teaching schedule & attendance (mobile-first)

Next.js app to help a teacher plan lessons, mark attendance, and track income. Data lives in Google Sheets; every month becomes a worksheet named `Cham cong YYYY-MM`.

### Highlights
- Create lessons (Victory, MN Nga Son, …) with optional daily/weekly recurrence
- Weekly view (Mon → Sun) grouped by morning / afternoon / evening, highlight today
- “Cham cong”: enter taught periods, adjust rate per period, auto-calc wages, cancel shifts
- “Tinh luong”: monthly summary with status badges
- Location suggestions via the `Locations` sheet
- Modern UX: toast notifications for success/error, alert-dialog confirmations for risky actions

### Stack
- Next.js App Router + TypeScript
- Tailwind CSS (mobile-first)
- lucide-react icons
- Google Sheets API (service account auth)

### Structure
```
app/
  page.tsx           -> weekly overview
  chamcong/page.tsx  -> daily attendance workflow
  schedule/page.tsx  -> create schedules
  payroll/page.tsx   -> monthly payroll summary
  api/*              -> schedules, attendance, cancel, payroll, locations
components/
  ScheduleForm, TodayList, WeeklyView, Payroll, BottomNav, AppProviders
  ui/ToastProvider, ui/AlertDialog, WeekdayPicker, icons
lib/
  sheets.ts          → Google Sheets helpers
  types.ts, date.ts
```

### Setup
1. Create a blank Google Sheet, grab `spreadsheetId` from the URL.
2. Create a Google Service Account, enable Google Sheets API, share the sheet with that account (Editor).
3. Copy `.env.example` → `.env` and fill in:
   ```bash
   GOOGLE_SHEETS_SPREADSHEET_ID=...
   GOOGLE_SA_EMAIL=...
   GOOGLE_SA_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
   ```
4. Install & run:
   ```bash
   npm install
   npm run dev
   ```

### Google Sheets model
- Month sheets: `Cham cong YYYY-MM`
- Columns (A → Q): `id, teacherName, location, date, weekday, startTime, endTime, periodsPlanned, periodsTaught, baseRate, dayRateOverride, wage, status, attendanceAt, notes, createdAt, updatedAt`
- `baseRate`: default rate per period configured when creating the schedule
- `dayRateOverride`: rate entered during attendance (fallback to `baseRate`)
- `wage`: calculated = effective rate × periods taught
- Status can be `scheduled`, `completed`, `cancelled`
- Sheet `Locations` (column A: `name`) feeds the location suggestions

### API recap
- `POST /api/schedules` – create schedules (handles recurrence)
- `GET /api/schedules?date=YYYY-MM-DD` – list schedules for a day
- `GET /api/schedules/week?start=YYYY-MM-DD&days=7` – weekly data
- `POST /api/attendance` – mark attendance `{ id, date, periodsTaught, dayRateOverride? }`
- `POST /api/schedules/cancel` – cancel a shift `{ id, date, reason? }`
- `GET /api/payroll?month=YYYY-MM` – payroll summary
- `GET /api/locations` – location suggestions

### Usage notes
- `baseRate` is interpreted as **rate per period**. If you skip the override when marking attendance, the default rate is used.
- Cancelling a shift sets status to `cancelled`, resets wage to 0, and appends the reason to notes.
- Toasts appear at the top-right for success/error; cancel and conflict actions surface alert dialogs.
- Bottom navigation: Trang chu (weekly) · Cham cong · Len lich · Tinh luong.

### Ideas for expansion
- PWA + push reminders before each shift
- Sync location list with the real roster of schools in Nga Son
- Export monthly payroll to PDF/Google Docs
- Charts / KPIs per teacher or location
- Optional authentication if you share the app with multiple staff
