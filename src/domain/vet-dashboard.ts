// VISTAS DEL PANEL DEL VETERINARIO, como DATOS.
//
// La vista elegida viaja en la URL (?vista=por-confirmar). ¿Por qué en la URL y no en un useState?
//   · Se puede recargar, compartir o guardar en favoritos y abre en la misma pestaña del panel.
//   · El botón "atrás" del navegador vuelve a la vista anterior.
//   · El servidor la lee y consulta SOLO esas citas: no se descarga todo para filtrar en el navegador.
//
// Lógica PURA (sin BD ni framework): se testea con fechas fijas, sin montar nada.
import type { AppointmentStatus } from "@/generated/prisma/enums";
import { addClinicDays } from "@/lib/clinic-time";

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
