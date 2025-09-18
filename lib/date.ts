import { format, parseISO } from 'date-fns';

export function ymd(date: Date) {
  return format(date, 'yyyy-MM-dd');
}

export function toWeekdayLabel(dateStr: string) {
  const d = parseISO(dateStr);
  return format(d, 'EEE');
}

export function classifyShift(startTime: string): 'morning' | 'afternoon' | 'evening' {
  const [h] = startTime.split(':').map(Number);
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}

