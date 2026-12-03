// "¿Cuánto falta?" en palabras: "en 25 min", "en 1 h 20 min", "mañana", "en 3 días".
// Función PURA (recibe los dos instantes): se prueba sin relojes falsos ni esperar de verdad.
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function timeUntil(target: Date, now: Date) {
  const ms = target.getTime() - now.getTime();
  if (ms <= 0) return "ahora"; //  Ya empezó (o está empezando): no "hace 2 min", sigue siendo la cita actual
  if (ms < MINUTE) return "en menos de 1 min";
  if (ms < HOUR) return `en ${Math.floor(ms / MINUTE)} min`;
  if (ms < DAY) {
    const hours = Math.floor(ms / HOUR);
    const minutes = Math.floor((ms % HOUR) / MINUTE);
    return minutes === 0 ? `en ${hours} h` : `en ${hours} h ${minutes} min`;
  }
  const days = Math.round(ms / DAY);
  return days === 1 ? "mañana" : `en ${days} días`;
}
