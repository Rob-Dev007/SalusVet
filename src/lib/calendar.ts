// ARITMÉTICA DEL CALENDARIO para el selector de fechas (components/date-picker.tsx).
//
// Trabaja con FECHAS DE CALENDARIO ("2026-12-04"), no con instantes: un cumpleaños o el día de una
// cita no tienen hora ni zona. Por eso todo se calcula en UTC (Date.UTC): así ninguna zona horaria
// puede correr el día (el clásico "elegí el 4 y se guardó el 3").
//
// Funciones puras: se prueban sin navegador.

export type CalendarDate = { year: number; month: number; day: number }; // month: 0 = enero

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

// "2026-12-04" → { year: 2026, month: 11, day: 4 }. Lo inválido ("2026-02-31", "hola") → null.
export function parseISODate(value: string | undefined | null): CalendarDate | null {
  const match = value ? ISO.exec(value) : null;
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]) - 1, Number(match[3])];
  const date = new Date(Date.UTC(year, month, day));
  // Date.UTC "corrige" el 31 de febrero a marzo: si no coincide, la fecha no existía.
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month || date.getUTCDate() !== day) return null;
  return { year, month, day };
}

export function toISODate({ year, month, day }: CalendarDate) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

// Suma días (puede cruzar meses y años): mover el foco con las flechas del teclado.
export function addDays(date: CalendarDate, days: number): CalendarDate {
  const next = new Date(Date.UTC(date.year, date.month, date.day + days));
  return { year: next.getUTCFullYear(), month: next.getUTCMonth(), day: next.getUTCDate() };
}

// Suma meses sin "desbordar": 31 de enero + 1 mes = 28 (o 29) de febrero, no 3 de marzo.
export function addMonths(date: CalendarDate, months: number): CalendarDate {
  const target = new Date(Date.UTC(date.year, date.month + months, 1));
  const year = target.getUTCFullYear();
  const month = target.getUTCMonth();
  return { year, month, day: Math.min(date.day, daysInMonth(year, month)) };
}

export function daysInMonth(year: number, month: number) {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

// Comparación por texto: "2026-12-04" < "2026-12-10" funciona porque el formato es fijo.
export function isOutOfRange(iso: string, min?: string, max?: string) {
  return Boolean((min && iso < min) || (max && iso > max));
}

// Cuadrícula del mes en SEMANAS QUE EMPIEZAN EL LUNES (como en Ecuador). null = celda vacía antes
// del día 1 o después del último. Siempre filas completas de 7.
export function monthGrid(year: number, month: number): (number | null)[][] {
  // getUTCDay: 0 = domingo. Lo pasamos a 0 = lunes.
  const firstWeekday = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth(year, month) }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
}
