import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { QUESTIONNAIRE_VERSION } from "@/domain/questionnaire";
import { DASHBOARD_VIEWS, type DashboardView, parseDashboardView, viewFilter } from "@/domain/vet-dashboard";
import { clinicDayKey, formatClinicDay, formatClinicTime, startOfClinicDay } from "@/lib/clinic-time";
import { getVetSummary, listVetAppointments } from "@/server/appointments/appointment.service";
import { requireRole } from "@/server/auth/session";
import { buttonClass } from "@/lib/ui";
import { statusAccentClass, statusBadgeClass, statusLabels, urgencyBadgeClass, urgencyLabels } from "../appointments/labels";
import { StatusButtons } from "../appointments/status-buttons";
import { speciesLabels } from "../pets/labels";

export const metadata: Metadata = { title: "Panel · SalusVet" };

// PANEL DEL VETERINARIO.
// La página en sí es ESTÁTICA (título y marco). Todo lo que depende de la sesión, de la URL o de la
// BD va dentro de <Suspense>: con Cache Components, el marco se sirve al instante y los datos llegan
// después. Por eso `searchParams` (una PROMESA) se pasa sin esperar y se lee DENTRO del Suspense:
// si la página la esperara aquí arriba, toda la página dejaría de poder prerenderizarse.
export default function AgendaPage({ searchParams }: PageProps<"/agenda">) {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10">
      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

type Appointment = Awaited<ReturnType<typeof listVetAppointments>>[number];

async function Dashboard({ searchParams }: { searchParams: PageProps<"/agenda">["searchParams"] }) {
  const vet = await requireRole("VET");
  const view = parseDashboardView((await searchParams).vista);
  // "Hoy" según la clínica: a las 22:00 en la clínica, en UTC ya es mañana.
  const todayStart = startOfClinicDay();

  // Resumen y lista en PARALELO: no dependen uno del otro.
  const [summary, appointments] = await Promise.all([
    getVetSummary(vet.id, todayStart),
    listVetAppointments(vet.id, viewFilter(view, todayStart)),
  ]);

  const cards: { view: DashboardView; label: string; value: number; hint: string }[] = [
    { view: "hoy", label: "Citas hoy", value: summary.today, hint: "Pendientes y confirmadas" },
    { view: "por-confirmar", label: "Por confirmar", value: summary.pending, hint: "Esperan tu respuesta" },
    { view: "proximas", label: "Próximos 7 días", value: summary.nextWeek, hint: "Sin contar hoy" },
    { view: "historial", label: "Atendidas", value: summary.attended30, hint: "Últimos 30 días" },
  ];

  return (
    <>
      <header>
        <p className="text-sm font-medium tracking-wide text-brand uppercase first-letter:uppercase">
          {formatClinicDay(todayStart)}
        </p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl">Hola, {greetingName(vet.name)}</h1>
        <p className="mt-1 text-muted">
          {summary.pending > 0
            ? `Tienes ${summary.pending} ${summary.pending === 1 ? "solicitud" : "solicitudes"} por confirmar.`
            : "No tienes solicitudes pendientes."}
        </p>
      </header>

      {/* TARJETAS DE RESUMEN. Cada una es un ENLACE a su vista: el número invita a hacer clic
          ("3 por confirmar" → ¿cuáles?). */}
      <ul className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((card) => (
          <li key={card.view}>
            <Link
              href={`/agenda?vista=${card.view}`}
              aria-current={view === card.view ? "page" : undefined}
              className="group flex h-full flex-col rounded-xl border border-border bg-surface p-4 hover:-translate-y-px hover:border-primary hover:shadow-md hover:shadow-primary/10 aria-[current=page]:border-primary aria-[current=page]:ring-1 aria-[current=page]:ring-primary"
            >
              <span className="text-sm text-muted">{card.label}</span>
              <span
                className={`mt-1 font-display text-4xl tabular-nums ${card.view === "por-confirmar" && card.value > 0 ? "text-amber-600 dark:text-amber-400" : ""}`}
              >
                {card.value}
              </span>
              <span className="mt-auto pt-2 text-xs text-muted">{card.hint}</span>
            </Link>
          </li>
        ))}
      </ul>

      {/* PESTAÑAS. <nav> + enlaces con aria-current: el lector de pantalla anuncia "página actual". */}
      <nav aria-label="Vistas del panel" className="mt-10 border-b border-border">
        <ul className="-mb-px flex gap-1 overflow-x-auto">
          {(Object.keys(DASHBOARD_VIEWS) as DashboardView[]).map((key) => (
            <li key={key}>
              <Link
                href={`/agenda?vista=${key}`}
                aria-current={view === key ? "page" : undefined}
                className="block border-b-2 border-transparent px-4 py-2.5 text-sm font-medium whitespace-nowrap text-muted hover:text-foreground aria-[current=page]:border-primary aria-[current=page]:text-brand"
              >
                {DASHBOARD_VIEWS[key].label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <section className="mt-6" aria-label={DASHBOARD_VIEWS[view].label}>
        {appointments.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted">
            {DASHBOARD_VIEWS[view].empty}
          </p>
        ) : view === "hoy" ? (
          <AppointmentList appointments={appointments} />
        ) : (
          <GroupedByDay appointments={appointments} />
        )}
      </section>
    </>
  );
}

// "Dra. Laura Méndez" → "Dra. Laura" · "Lennin Fabricio Gómez" → "Lennin". Tomar solo la primera
// palabra daba "Hola, Dra.": el título va pegado al nombre, no lo reemplaza.
function greetingName(fullName: string) {
  const [first, second] = fullName.trim().split(/\s+/);
  return /^dra?\.?$/i.test(first) && second ? `${first} ${second}` : first;
}

// Agrupa por DÍA de la clínica. Las citas ya llegan ordenadas, así que basta con ir abriendo un
// grupo nuevo cada vez que cambia el día (un solo recorrido, sin ordenar de nuevo).
function GroupedByDay({ appointments }: { appointments: Appointment[] }) {
  const groups: { key: string; day: Date; items: Appointment[] }[] = [];
  for (const appointment of appointments) {
    const key = clinicDayKey(appointment.scheduledAt);
    const last = groups.at(-1);
    if (last?.key === key) last.items.push(appointment);
    else groups.push({ key, day: appointment.scheduledAt, items: [appointment] });
  }

  return (
    <div className="flex flex-col gap-8">
      {groups.map((group) => (
        <section key={group.key} aria-label={formatClinicDay(group.day)}>
          <h2 className="mb-3 text-sm font-semibold tracking-wide text-muted uppercase">
            {formatClinicDay(group.day)} <span className="font-normal">· {group.items.length}</span>
          </h2>
          <AppointmentList appointments={group.items} />
        </section>
      ))}
    </div>
  );
}

function AppointmentList({ appointments }: { appointments: Appointment[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {appointments.map((appointment) => (
        <AppointmentCard key={appointment.id} appointment={appointment} />
      ))}
    </ul>
  );
}

function AppointmentCard({ appointment }: { appointment: Appointment }) {
  const pre = appointment.preConsultation;
  return (
    // Franja de color a la izquierda según el estado: se reconoce de un vistazo, como en la vista del dueño.
    <li className={`rounded-xl border border-l-4 border-border bg-background p-4 ${statusAccentClass[appointment.status]}`}>
      <div className="flex gap-4">
        {/* Hora grande, en su propia columna: en una agenda es lo primero que se busca. */}
        <p className="w-14 shrink-0 font-display text-2xl leading-none tabular-nums">{formatClinicTime(appointment.scheduledAt)}</p>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-semibold">
                {appointment.pet.name} <span className="font-normal text-muted">· {speciesLabels[appointment.pet.species]}</span>
              </p>
              <p className="text-sm text-muted">Dueño: {appointment.pet.owner.name}</p>
            </div>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass[appointment.status]}`}>
              {statusLabels[appointment.status]}
            </span>
          </div>

          <p className="mt-2 text-sm">
            <span className="text-muted">Motivo: </span>
            {appointment.reason}
          </p>

          {pre ? (
            // <details> nativo: desplegable accesible sin JavaScript. Abierto de entrada si es grave.
            <details
              open={pre.urgency === "EMERGENCY" || pre.urgency === "HIGH"}
              className="group mt-3 rounded-lg bg-surface p-3 text-sm ring-1 ring-border"
            >
              <summary className="flex cursor-pointer list-none items-center gap-2 font-medium [&::-webkit-details-marker]:hidden">
                <span aria-hidden className="text-muted transition-transform group-open:rotate-90">
                  ›
                </span>
                Pre-consulta
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${urgencyBadgeClass[pre.urgency]}`}>
                  {urgencyLabels[pre.urgency]}
                </span>
              </summary>
              <p className="mt-2 font-medium">{pre.chiefComplaint}</p>
              <p className="mt-1 whitespace-pre-line text-muted">{pre.summary}</p>
              {pre.symptoms.length > 0 && (
                <ul className="mt-2 flex flex-wrap gap-1">
                  {pre.symptoms.map((symptom) => (
                    <li key={symptom} className="rounded-full bg-background px-2 py-0.5 text-xs ring-1 ring-border">
                      {symptom}
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-2 text-xs text-muted">
                {/* El origen sale de la columna aiModel (versión del cuestionario o modelo de IA). */}
                {pre.aiModel === QUESTIONNAIRE_VERSION
                  ? "Respuestas del dueño al cuestionario. La urgencia la calcula el sistema; no es un diagnóstico."
                  : "Generado por IA a partir de lo que contó el dueño. No es un diagnóstico."}
              </p>
            </details>
          ) : (
            <p className="mt-2 text-xs text-muted">Sin pre-consulta.</p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <StatusButtons appointmentId={appointment.id} status={appointment.status} actor="VET" />
            {/* Ficha clínica: solo tiene sentido en una cita atendida. Las reglas finas (autor, vet
                asignado) las vuelve a aplicar la página de la ficha. */}
            {appointment.status === "ATTENDED" && (
              <Link
                href={`/appointments/${appointment.id}/record`}
                className={buttonClass(appointment.clinicalRecord ? "secondary" : "primary", "sm")}
              >
                {appointment.clinicalRecord ? "Ver ficha" : "Llenar ficha"}
              </Link>
            )}
            <Link href={`/pets/${appointment.pet.id}`} className="link-underline text-sm text-brand">
              Historial de {appointment.pet.name}
            </Link>
          </div>
        </div>
      </div>
    </li>
  );
}

// Esqueleto mientras cargan los datos: misma forma que el panel, así la página no "salta".
function DashboardSkeleton() {
  return (
    <div aria-hidden className="animate-pulse">
      <div className="h-4 w-40 rounded bg-surface" />
      <div className="mt-3 h-9 w-56 rounded bg-surface" />
      <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 rounded-xl bg-surface" />
        ))}
      </div>
      <div className="mt-10 h-10 rounded bg-surface" />
      <div className="mt-6 h-32 rounded-xl bg-surface" />
    </div>
  );
}
