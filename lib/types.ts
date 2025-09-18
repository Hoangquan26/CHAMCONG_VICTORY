export type Shift = 'morning' | 'afternoon' | 'evening';

export interface ScheduleInput {
  teacherName: string;
  location: 'Victory' | 'MN Nga Sơn' | string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  periodsPlanned: number; // số tiết dự kiến
  baseRate: number; // đơn giá mỗi tiết (đ)
  notes?: string;
  recurrence?: {
    type: 'none' | 'daily' | 'weekly';
    interval?: number; // mỗi n ngày/tuần
    byWeekday?: number[]; // 0-6 (Sun-Sat) cho weekly
    until?: string; // YYYY-MM-DD
    count?: number; // số lần
  };
}

export interface ScheduleRow {
  id: string;
  teacherName: string;
  location: string;
  date: string; // YYYY-MM-DD
  weekday: string; // Mon, Tue, ...
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  periodsPlanned: number;
  periodsTaught: number;
  baseRate: number;
  dayRateOverride?: number | '';
  wage: number;
  status: 'scheduled' | 'completed' | 'cancelled';
  attendanceAt?: string; // ISO
  notes?: string;
  createdAt: string; // ISO
  updatedAt: string; // ISO
}

export interface AttendanceInput {
  id: string;
  periodsTaught: number;
  dayRateOverride?: number;
}
