export interface QuincenaInfo {
  quincenaKey: string; // e.g. "2026-12-Q2"
  year: number;
  month: number; // 1-12
  half: 1 | 2;
  startDay: number;
  endDay: number;
  currentDayInQuincena: number;
  totalDaysInQuincena: number;
  daysLeftInQuincena: number;
  daysLeftInMonth: number;
  totalDaysInMonth: number;
  weeksLeftInMonth: number;
}

export function getDaysInMonth(year: number, month1Based: number): number {
  return new Date(year, month1Based, 0).getDate();
}

/**
 * Generates quincenaKey: "YYYY-MM-Q1" for days 1-14, "YYYY-MM-Q2" for days 15-31.
 */
export function getQuincenaKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const half = date.getDate() <= 14 ? 'Q1' : 'Q2';
  return `${year}-${month}-${half}`;
}

export function getQuincenaInfo(date: Date = new Date()): QuincenaInfo {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const totalDaysInMonth = getDaysInMonth(year, month);
  const half: 1 | 2 = day <= 14 ? 1 : 2;
  const startDay = half === 1 ? 1 : 15;
  const endDay = half === 1 ? 14 : totalDaysInMonth;
  const totalDaysInQuincena = endDay - startDay + 1;
  const currentDayInQuincena = day - startDay + 1;
  const daysLeftInQuincena = Math.max(1, endDay - day + 1);
  const daysLeftInMonth = Math.max(1, totalDaysInMonth - day + 1);
  const weeksLeftInMonth = Math.max(0.25, daysLeftInMonth / 7);

  return {
    quincenaKey: getQuincenaKey(date),
    year,
    month,
    half,
    startDay,
    endDay,
    currentDayInQuincena,
    totalDaysInQuincena,
    daysLeftInQuincena,
    daysLeftInMonth,
    totalDaysInMonth,
    weeksLeftInMonth,
  };
}

export function getMonthKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('es-VE', {
    day: '2-digit',
    month: 'short',
  }).format(d);
}
