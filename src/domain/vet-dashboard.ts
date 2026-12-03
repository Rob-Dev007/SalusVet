// VISTAS DEL PANEL DEL VETERINARIO, como DATOS.
//
// La vista elegida viaja en la URL (?vista=por-confirmar). ¿Por qué en la URL y no en un useState?
//   · Se puede recargar, compartir o guardar en favoritos y abre en la misma pestaña del panel.
//   · El botón "atrás" del navegador vuelve a la vista anterior.
//   · El servidor la lee y consulta SOLO esas citas: no se descarga todo para filtrar en el navegador.
//
// Lógica PURA (sin BD ni framework): se testea con fechas fijas, sin montar nada.
import type { AppointmentStatus } from "@/generated/prisma/enums";
import { addClinicDays, clinicDayKey } from "@/lib/clinic-time";

export const DASHBOARD_VIEWS = {
  hoy: { label: "Hoy", empty: "No tienes citas para hoy." },
  "por-confirmar": { label: "Por confirmar", empty: "No hay solicitudes pendientes. ¡Todo al día!" },
  proximas: { label: "Próximas", empty: "No tienes citas confirmadas ni pendientes en los próximos días." },
  historial: { label: "Historial", empty: "Todavía no hay citas pasadas." },
} as const;

export type DashboardView = keyof typeof DASHBOARD_VIEWS;

// La URL la escribe cualquiera: "?vista=hackeo" o "?vista=" no deben romper la página.
// Lo desconocido cae en la vista por defecto.
export function parseDashboardView(value: unknown): DashboardView {
  return typeof value === "string" && Object.hasOwn(DASHBOARD_VIEWS, value) ? (value as DashboardView) : "hoy";
}

// Estados que todavía OCUPAN un turno (mismo criterio que el índice anti doble reserva).
export const ACTIVE_STATUSES = ["PENDING", "CONFIRMED"] as const satisfies readonly AppointmentStatus[];

// Qué citas muestra cada vista. Devuelve un filtro SIN Prisma: rango de fechas, estados y orden.
// El servicio lo traduce a la consulta. Así la regla ("¿qué es próximas?") vive en un solo lugar.
export type ViewFilter = {
  from?: Date; //                     Desde (incluido)
  to?: Date; //                       Hasta (excluido)
  statuses?: readonly AppointmentStatus[];
  order: "asc" | "desc";
  limit?: number;
};

export function viewFilter(view: DashboardView, todayStart: Date): ViewFilter {
  const tomorrow = addClinicDays(todayStart, 1);
  switch (view) {
    case "hoy":
      // TODAS las de hoy, también las atendidas o canceladas: el vet ve cómo va su día completo.
      return { from: todayStart, to: tomorrow, order: "asc" };
    case "por-confirmar":
      // Solo las que esperan respuesta y todavía no pasaron (una pendiente de ayer ya no se confirma).
      return { from: todayStart, statuses: ["PENDING"], order: "asc" };
    case "proximas":
      return { from: tomorrow, statuses: ACTIVE_STATUSES, order: "asc", limit: 100 };
    case "historial":
      // Lo más reciente primero; con tope, para que la página no crezca sin fin con los años.
      return { to: todayStart, order: "desc", limit: 50 };
  }
}

// Rangos de las tarjetas de resumen.
export function summaryRanges(todayStart: Date) {
  return {
    today: { from: todayStart, to: addClinicDays(todayStart, 1) },
    nextWeek: { from: addClinicDays(todayStart, 1), to: addClinicDays(todayStart, 8) },
    last30Days: { from: addClinicDays(todayStart, -30), to: addClinicDays(todayStart, 1) },
  };
}

// ---- GRÁFICO DE LA SEMANA ----
// Cuántas citas activas hay en cada uno de los próximos `days` días (hoy incluido). Recibe solo
// las FECHAS (la consulta trae una columna, no la cita entera) y devuelve un grupo por día, también
// los días vacíos: un gráfico con huecos saltados mentiría sobre la semana.
export type DayBucket = { key: string; day: Date; count: number };

export function weekBuckets(todayStart: Date, dates: readonly Date[], days = 7): DayBucket[] {
  const buckets = Array.from({ length: days }, (_, i) => {
    const day = addClinicDays(todayStart, i);
    return { key: clinicDayKey(day), day, count: 0 };
  });
  const byKey = new Map(buckets.map((bucket) => [bucket.key, bucket]));
  for (const date of dates) {
    const bucket = byKey.get(clinicDayKey(date));
    if (bucket) bucket.count++; // Fuera del rango: se ignora (no inventa días)
  }
  return buckets;
}

// ---- PROGRESO DEL DÍA ----
// Una cita está "resuelta" cuando ya no espera nada: atendida, no se presentó o cancelada.
// Las canceladas cuentan como resueltas pero no ocupan agenda: el total son las que hubo que mirar.
const RESOLVED_STATUSES: readonly AppointmentStatus[] = ["ATTENDED", "NO_SHOW", "CANCELLED"];

export function dayProgress(counts: Partial<Record<AppointmentStatus, number>>) {
  const total = Object.values(counts).reduce((sum, n) => sum + (n ?? 0), 0);
  const resolved = RESOLVED_STATUSES.reduce((sum, status) => sum + (counts[status] ?? 0), 0);
  return {
    total,
    resolved,
    attended: counts.ATTENDED ?? 0,
    remaining: total - resolved,
    // Día sin citas = 0 %, no NaN (0 / 0).
    percent: total === 0 ? 0 : Math.round((resolved / total) * 100),
  };
}
