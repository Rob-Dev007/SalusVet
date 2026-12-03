// HORA DE LA CLÍNICA. Regla de oro de las fechas:
//   · En la BD, SIEMPRE el instante exacto en UTC (columna Timestamptz).
//   · En la UI, SIEMPRE en la zona horaria de la clínica, no en la del servidor ni del navegador.
// El servidor de Vercel puede estar en Virginia y la BD en São Paulo: "las 10:00" solo tiene
// sentido si decimos "las 10:00 en la clínica".
//
// Sin "server-only": lo usan tanto el servidor (validar) como los componentes (mostrar).
import { TZDate } from "@date-fns/tz";

// Zona IANA de la clínica (SalusVet está en Loja, Ecuador). Un nombre IANA (no un offset fijo
// como "-05:00") sigue funcionando aunque el país adopte horario de verano en el futuro.
export const CLINIC_TIME_ZONE = "America/Guayaquil";

export const SLOT_MINUTES = 30; //   Turnos de 30 minutos: 08:00, 08:30, 09:00...
export const OPENING_HOUR = 8; //    Primer turno 08:00
export const CLOSING_HOUR = 18; //   Último turno 17:30

// Lista de turnos ["08:00", "08:30", ..., "17:30"], DERIVADA de las constantes de arriba: si la
// clínica cambia su horario, se cambia en un solo lugar y el formulario y la validación lo siguen.
export const CLINIC_SLOTS: readonly string[] = Array.from(
  { length: ((CLOSING_HOUR - OPENING_HOUR) * 60) / SLOT_MINUTES },
  (_, i) => {
    const minutes = OPENING_HOUR * 60 + i * SLOT_MINUTES;
    return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
  },
);

// "2026-11-24T10:30" (lo que envía <input type="datetime-local">, SIN zona) → instante UTC,
// interpretando esa hora como hora de la clínica.
export function parseClinicDateTime(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const [, year, month, day, hour, minute] = match.map(Number);
  const local = new TZDate(year, month - 1, day, hour, minute, CLINIC_TIME_ZONE);
  return new Date(local.getTime());
}

// Hora y minuto de un instante, vistos desde la clínica.
export function clinicClock(date: Date) {
  const local = new TZDate(date, CLINIC_TIME_ZONE);
  return { hour: local.getHours(), minute: local.getMinutes() };
}

export function isBookableSlot(date: Date) {
  const { hour, minute } = clinicClock(date);
  return minute % SLOT_MINUTES === 0 && hour >= OPENING_HOUR && hour < CLOSING_HOUR;
}

// "lunes, 24 de noviembre de 2026, 10:30" en hora de la clínica.
export function formatClinicDateTime(date: Date) {
  return new Intl.DateTimeFormat("es", {
    timeZone: CLINIC_TIME_ZONE,
    dateStyle: "full",
    timeStyle: "short",
  }).format(date);
}

// Medianoche de HOY en la clínica (no en el servidor), como instante UTC.
export function startOfClinicDay(now = new Date()) {
  const local = new TZDate(now, CLINIC_TIME_ZONE);
  return new Date(new TZDate(local.getFullYear(), local.getMonth(), local.getDate(), CLINIC_TIME_ZONE).getTime());
}

// Suma días a una medianoche de la clínica y devuelve la medianoche resultante (instante UTC).
// Con TZDate y no con "+ 24 horas": si algún día hubiera horario de verano, un día tendría 23 o
// 25 horas y sumar milisegundos fijos dejaría la "medianoche" a la 01:00.
export function addClinicDays(dayStart: Date, days: number) {
  const local = new TZDate(dayStart, CLINIC_TIME_ZONE);
  return new Date(new TZDate(local.getFullYear(), local.getMonth(), local.getDate() + days, CLINIC_TIME_ZONE).getTime());
}

// "10:30" en hora de la clínica.
export function formatClinicTime(date: Date) {
  return new Intl.DateTimeFormat("es", { timeZone: CLINIC_TIME_ZONE, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(date);
}

// "jueves, 3 de diciembre" en hora de la clínica (para agrupar citas por día).
export function formatClinicDay(date: Date) {
  return new Intl.DateTimeFormat("es", { timeZone: CLINIC_TIME_ZONE, weekday: "long", day: "numeric", month: "long" }).format(date);
}

// Clave "2026-12-03" del día en la clínica: dos citas del mismo día dan la misma clave.
export function clinicDayKey(date: Date) {
  const local = new TZDate(date, CLINIC_TIME_ZONE);
  return `${local.getFullYear()}-${String(local.getMonth() + 1).padStart(2, "0")}-${String(local.getDate()).padStart(2, "0")}`;
}

// ¿Ya llegó la hora de la cita? (exactamente a la hora cuenta como empezada). `now` se puede pasar
// para que toda una página use la MISMA hora; por defecto, la actual.
export function hasStarted(scheduledAt: Date, now = new Date()) {
  return scheduledAt.getTime() <= now.getTime();
}
