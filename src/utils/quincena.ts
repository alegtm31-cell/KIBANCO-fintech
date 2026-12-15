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

export interface QuincenaWindow {
  quincenaKey: string;
  year: number;
  month: number; // 1-12
  half: 1 | 2;
  startDay: number;
  endDay: number;
  totalDays: number;
  elapsedDays: number;
  daysRemaining: number;
  elapsedPct: number;
  status: 'past' | 'current' | 'future';
}

export function getDaysInMonth(year: number, month1Based: number): number {
  return new Date(year, month1Based, 0).getDate();
}

export function buildQuincenaKey(
  year: number,
  month1Based: number,
  half: 1 | 2
): string {
  return `${year}-${String(month1Based).padStart(2, '0')}-Q${half}`;
}

/**
 * Generates quincenaKey: "YYYY-MM-Q1" for days 1-14, "YYYY-MM-Q2" for days 15-31.
 */
export function getQuincenaKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const half: 1 | 2 = date.getDate() <= 14 ? 1 : 2;
  return buildQuincenaKey(year, month, half);
}

export function getQuincenaWindowByKey(
  quincenaKey: string,
  now: Date = new Date()
): QuincenaWindow {
  const match = quincenaKey.match(/^(\d{4})-(\d{2})-Q([12])$/);
  const year = match ? Number.parseInt(match[1], 10) : now.getFullYear();
  const month = match ? Number.parseInt(match[2], 10) : now.getMonth() + 1;
  const half: 1 | 2 = match && match[3] === '2' ? 2 : 1;

  const daysInMonth = getDaysInMonth(year, month);
  const startDay = half === 1 ? 1 : 15;
  const endDay = half === 1 ? 14 : daysInMonth;
  const totalDays = endDay - startDay + 1;

  const startDate = new Date(year, month - 1, startDay, 0, 0, 0, 0);
  const endDate = new Date(year, month - 1, endDay, 23, 59, 59, 999);

  let status: QuincenaWindow['status'] = 'current';
  let elapsedDays = 1;
  let daysRemaining = totalDays;

  if (now.getTime() > endDate.getTime()) {
    status = 'past';
    elapsedDays = totalDays;
    daysRemaining = 0;
  } else if (now.getTime() < startDate.getTime()) {
    status = 'future';
    elapsedDays = 0;
    daysRemaining = totalDays;
  } else {
    status = 'current';
    elapsedDays = Math.min(totalDays, Math.max(1, now.getDate() - startDay + 1));
    daysRemaining = Math.max(1, endDay - now.getDate() + 1);
  }

  const elapsedPct =
    totalDays > 0 ? Math.min(100, Math.max(0, (elapsedDays / totalDays) * 100)) : 0;

  return {
    quincenaKey: buildQuincenaKey(year, month, half),
    year,
    month,
    half,
    startDay,
    endDay,
    totalDays,
    elapsedDays,
    daysRemaining,
    elapsedPct,
    status,
  };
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
