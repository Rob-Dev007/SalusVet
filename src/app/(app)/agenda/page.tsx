import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { type IconName, icons } from "@/components/icons";
import { QUESTIONNAIRE_VERSION } from "@/domain/questionnaire";
import { DASHBOARD_VIEWS, type DashboardView, type DayBucket, parseDashboardView, viewFilter } from "@/domain/vet-dashboard";
import { CLINIC_TIME_ZONE, clinicDayKey, formatClinicDay, formatClinicTime, startOfClinicDay } from "@/lib/clinic-time";
import { badgeClass, buttonClass, chipClass, chipListClass } from "@/lib/ui";
import { getVetInsights, getVetSummary, listVetAppointments } from "@/server/appointments/appointment.service";
import { requireRole } from "@/server/auth/session";
import { statusAccentClass, statusBadgeClass, statusLabels, urgencyBadgeClass, urgencyLabels } from "../appointments/labels";
import { StatusButtons } from "../appointments/status-buttons";
import { availableTransitionsAt } from "@/domain/appointment-transitions";
import { DateTile } from "@/components/date-tile";
import { speciesEmoji, speciesLabels } from "../pets/labels";
import { CountUp, Countdown, LiveClock } from "@/components/live";

export const metadata: Metadata = { title: "Panel · SalusVet" };

// PANEL DEL VETERINARIO.
// La página en sí es ESTÁTICA (el marco). Todo lo que depende de la sesión, de la URL o de la BD va
// dentro de <Suspense>: con Cache Components, el marco se sirve al instante y los datos llegan
// después. `searchParams` (una PROMESA) se pasa sin esperar y se lee DENTRO del Suspense.
export default function AgendaPage({ searchParams }: PageProps<"/agenda">) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

type Appointment = Awaited<ReturnType<typeof listVetAppointments>>[number];
type Insights = Awaited<ReturnType<typeof getVetInsights>>;

async function Dashboard({ searchParams }: { searchParams: PageProps<"/agenda">["searchParams"] }) {
  const vet = await requireRole("VET");
  const view = parseDashboardView((await searchParams).vista);
  const now = new Date();
  // "Hoy" según la clínica: a las 22:00 en la clínica, en UTC ya es mañana.
  const todayStart = startOfClinicDay(now);

  // Las tres lecturas en PARALELO: no dependen unas de otras.
  const [summary, insights, appointments] = await Promise.all([
    getVetSummary(vet.id, todayStart),
    getVetInsights(vet.id, todayStart, now),
    listVetAppointments(vet.id, viewFilter(view, todayStart)),
  ]);

  const cards: { view: DashboardView; label: string; value: number; hint: string; icon: IconName; tone: string }[] = [
    { view: "hoy", label: "Citas hoy", value: summary.today, hint: "Pendientes y confirmadas", icon: "calendar", tone: "bg-accent text-accent-foreground" },
    {
      view: "por-confirmar",
      label: "Por confirmar",
      value: summary.pending,
      hint: summary.pending > 0 ? "Esperan tu respuesta" : "Todo al día",
      icon: "inbox",
      tone: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
    },
    { view: "proximas", label: "Próximos 7 días", value: summary.nextWeek, hint: "Sin contar hoy", icon: "trend", tone: "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300" },
    { view: "historial", label: "Atendidas", value: summary.attended30, hint: "Últimos 30 días", icon: "check", tone: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300" },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* ENCABEZADO: fecha, saludo y reloj de la clínica. */}
      <header className="rise-in flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-brand first-letter:uppercase">{formatClinicDay(todayStart)}</p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl">Hola, {greetingName(vet.name)}</h1>
          <p className="mt-1.5 text-muted">
            {summary.pending > 0
              ? `Tienes ${summary.pending} ${summary.pending === 1 ? "solicitud" : "solicitudes"} por confirmar.`
              : "No tienes solicitudes pendientes. ¡Buen trabajo!"}
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-border bg-surface py-1.5 pr-4 pl-1.5 text-sm shadow-sm">
          <span className="flex size-7 items-center justify-center rounded-full bg-background text-brand ring-1 ring-border">
            <icons.clock className="size-4" />
          </span>
          <span className="font-semibold">
            <LiveClock now={now.toISOString()} />
          </span>
          <span className="text-muted">· Loja</span>
        </div>
      </header>

      {/* TARJETAS DE RESUMEN. Cada una es un ENLACE a su vista: el número invita a hacer clic. */}
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {cards.map((card, index) => {
          const Icon = icons[card.icon];
          return (
            <li key={card.view} className="rise-in" style={{ animationDelay: `${60 + index * 50}ms` }}>
              <Link
                href={`/agenda?vista=${card.view}#agenda`}
                aria-current={view === card.view ? "page" : undefined}
                className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-background shadow-sm hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-lg hover:shadow-primary/10 aria-[current=page]:border-primary aria-[current=page]:ring-1 aria-[current=page]:ring-primary p-3.5 sm:p-5"
              >
                {/* Brillo decorativo que aparece al pasar el mouse. */}
                <span
                  aria-hidden
                  className="pointer-events-none absolute -top-10 -right-10 size-32 rounded-full bg-primary/10 opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100"
                />
                {/* En móvil la tarjeta mide ~160 px: título compacto e ícono más chico, para que
                    "Próximos 7 días" no empuje el número. */}
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[13px] leading-snug font-medium text-muted sm:text-sm">{card.label}</span>
                  <span className={`flex size-8 shrink-0 items-center justify-center rounded-xl sm:size-9 ${card.tone}`}>
                    <Icon className="size-4 sm:size-[18px]" />
                  </span>
                </div>
                <span
                  className={`mt-3 font-display text-4xl leading-none sm:text-5xl ${card.view === "por-confirmar" && card.value > 0 ? "text-amber-600 dark:text-amber-400" : ""}`}
                >
                  <CountUp value={card.value} />
                </span>
                <span className="mt-auto flex items-center gap-1 pt-3 text-xs text-muted">
                  {card.hint}
                  <icons.arrowRight className="size-3.5 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      {/* PRÓXIMA CITA + PROGRESO DEL DÍA */}
      {/* 3 columnas recién en xl (1280+): con la barra lateral abierta, en lg (1024) quedan ~770 px
          de contenido y "Progreso de hoy" no cabía en un tercio (la leyenda se cortaba). */}
      <div className="grid gap-4 xl:grid-cols-3">
        <div className="rise-in xl:col-span-2" style={{ animationDelay: "260ms" }}>
          <NextAppointment next={insights.next} now={now} />
        </div>
        <div className="rise-in" style={{ animationDelay: "320ms" }}>
          <TodayProgress progress={insights.today} />
        </div>
      </div>

      <div className="rise-in" style={{ animationDelay: "380ms" }}>
        <WeekChart week={insights.week} />
      </div>

      {/* AGENDA: pestañas + lista. id="agenda": las tarjetas de arriba saltan hasta aquí. */}
      <section id="agenda" aria-label="Agenda" className="scroll-mt-20 rounded-2xl border border-border bg-background shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
          <h2 className="text-base font-semibold">Agenda</h2>
          {/* Control segmentado. <nav> + aria-current: el lector de pantalla anuncia "página actual".
              En móvil, cuadrícula 2×2 a todo el ancho: en fila no cabían ("Historial" se cortaba por
              debajo de ~420 px y había que deslizar). Desde sm, en fila. */}
          <nav aria-label="Vistas del panel" className="w-full sm:w-auto">
            <ul className="grid grid-cols-2 gap-1 rounded-xl bg-surface p-1 ring-1 ring-border sm:flex">
              {(Object.keys(DASHBOARD_VIEWS) as DashboardView[]).map((key) => (
                <li key={key}>
                  <Link
                    href={`/agenda?vista=${key}#agenda`}
                    aria-current={view === key ? "page" : undefined}
                    className="block rounded-lg px-3 py-1.5 text-center text-sm font-medium whitespace-nowrap text-muted hover:text-foreground aria-[current=page]:bg-background aria-[current=page]:text-brand aria-[current=page]:shadow-sm aria-[current=page]:ring-1 aria-[current=page]:ring-border"
                  >
                    {DASHBOARD_VIEWS[key].label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="p-4 sm:p-5">
          {appointments.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-4 py-12 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-surface text-muted ring-1 ring-border">
                <icons.calendar />
              </span>
              <p className="text-sm text-muted">{DASHBOARD_VIEWS[view].empty}</p>
            </div>
          ) : view === "hoy" ? (
            <AppointmentList appointments={appointments} now={now} />
          ) : (
            <GroupedByDay appointments={appointments} now={now} />
          )}
        </div>
      </section>
    </div>
  );
}

// "Dra. Laura Méndez" → "Dra. Laura" · "Lennin Fabricio Gómez" → "Lennin". El título va pegado al
// nombre, no lo reemplaza (tomar solo la primera palabra daba "Hola, Dra.").
function greetingName(fullName: string) {
  const [first, second] = fullName.trim().split(/\s+/);
  return /^dra?\.?$/i.test(first) && second ? `${first} ${second}` : first;
}

// ---- PRÓXIMA CITA: tarjeta destacada en el azul de la marca, con cuenta regresiva en vivo ----
function NextAppointment({ next, now }: { next: Insights["next"]; now: Date }) {
  return (
    <article className="relative flex h-full min-h-56 flex-col overflow-hidden rounded-2xl bg-linear-to-br from-navy via-[#01467a] to-[#0a6bb0] p-5 text-white shadow-lg shadow-navy/25 sm:p-6">
      {/* Anillos decorativos (los mismos del lado izquierdo del login): identidad de la marca. */}
      <span aria-hidden className="pointer-events-none absolute -top-24 -right-16 size-64 rounded-full border border-white/10" />
      <span aria-hidden className="pointer-events-none absolute -top-10 -right-2 size-36 rounded-full border border-white/10" />

      <div className="relative flex items-center justify-between gap-3">
        <span className="text-xs font-semibold tracking-[0.14em] text-white/70 uppercase">Próxima cita</span>
        {next && (
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
            {/* Punto que "late": algo está por pasar. */}
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-300 opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-300" />
            </span>
            <Countdown at={next.scheduledAt.toISOString()} now={now.toISOString()} />
          </span>
        )}
      </div>

      {next ? (
        <div className="relative mt-4 flex flex-1 flex-col">
          <div className="flex flex-wrap items-end gap-x-5 gap-y-2">
            <p className="font-display text-5xl leading-none tabular-nums sm:text-6xl">{formatClinicTime(next.scheduledAt)}</p>
            <div className="pb-1">
              <p className="text-lg font-semibold">
                {next.pet.name} <span className="font-normal text-white/70">· {speciesLabels[next.pet.species]}</span>
              </p>
              <p className="text-sm text-white/70">
                {clinicDayKey(next.scheduledAt) === clinicDayKey(now) ? "Hoy" : <span className="first-letter:uppercase">{formatClinicDay(next.scheduledAt)}</span>} ·{" "}
                {next.pet.owner.name}
              </p>
            </div>
          </div>

          <p className="mt-4 line-clamp-2 text-sm text-white/85">
            <span className="text-white/60">Motivo: </span>
            {next.reason}
          </p>

          <div className="mt-auto flex flex-wrap items-center gap-3 pt-5">
            <span className={`${badgeClass} bg-white/15`}>{statusLabels[next.status]}</span>
            {next.preConsultation && (
              <span className={`${badgeClass} ${urgencyBadgeClass[next.preConsultation.urgency]}`}>
                Urgencia: {urgencyLabels[next.preConsultation.urgency]}
              </span>
            )}
            <Link
              href={`/pets/${next.pet.id}`}
              className="group ml-auto inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-navy shadow-sm hover:-translate-y-px hover:shadow-md"
            >
              Historial de {next.pet.name}
              <icons.arrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="relative flex flex-1 flex-col items-start justify-center gap-2 py-6">
          <p className="font-display text-2xl">Sin citas por delante</p>
          <p className="max-w-sm text-sm text-white/70">Cuando un dueño reserve, la próxima cita aparecerá aquí con su cuenta regresiva.</p>
        </div>
      )}
    </article>
  );
}

// ---- PROGRESO DEL DÍA: anillo con el % de citas de hoy ya resueltas ----
const RING_RADIUS = 42;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

function TodayProgress({ progress }: { progress: Insights["today"] }) {
  const offset = RING_LENGTH * (1 - progress.percent / 100);
  const other = progress.resolved - progress.attended; // Canceladas y no se presentó

  return (
    <article className="flex h-full flex-col rounded-2xl border border-border bg-background p-5 shadow-sm sm:p-6">
      <h2 className="text-sm font-semibold">Progreso de hoy</h2>
      <div className="mt-4 flex flex-1 items-center gap-5">
        <div className="relative size-28 shrink-0">
          <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden>
            <circle cx="50" cy="50" r={RING_RADIUS} fill="none" strokeWidth="9" className="stroke-surface" />
            <circle
              cx="50"
              cy="50"
              r={RING_RADIUS}
              fill="none"
              strokeWidth="9"
              strokeLinecap="round"
              className="progress-ring stroke-primary dark:stroke-brand"
              strokeDasharray={RING_LENGTH}
              strokeDashoffset={progress.total === 0 ? RING_LENGTH : offset}
              style={{ "--ring-length": RING_LENGTH } as React.CSSProperties}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-display text-3xl leading-none">
              <CountUp value={progress.percent} />
              <span className="text-base">%</span>
            </span>
            <span className="mt-0.5 text-[11px] text-muted">resuelto</span>
          </div>
        </div>
        <dl className="flex max-w-xs min-w-0 flex-1 flex-col gap-2.5 text-sm">
          <Legend color="bg-emerald-500" label="Atendidas" value={progress.attended} />
          <Legend color="bg-primary dark:bg-brand" label="Por atender" value={progress.remaining} />
          {/* "Descartadas" = canceladas + no se presentó: ya no se van a atender. */}
          <Legend color="bg-border" label="Descartadas" value={other} />
        </dl>
      </div>
      <p className="mt-4 text-xs text-muted">
        {progress.total === 0
          ? "Hoy no tienes citas agendadas."
          : progress.remaining === 0
            ? "¡Terminaste las citas de hoy!"
            : `${progress.remaining} de ${progress.total} citas por atender.`}
      </p>
    </article>
  );
}

function Legend({ color, label, value }: { color: string; label: string; value: number }) {
  return (
    <div className="flex items-center gap-2">
      <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${color}`} />
      <dt className="truncate text-muted">{label}</dt>
      <dd className="ml-auto font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

// ---- SEMANA: barras con las citas activas de los próximos 7 días ----
const weekdayFormat = new Intl.DateTimeFormat("es", { timeZone: CLINIC_TIME_ZONE, weekday: "short" });
const dayNumberFormat = new Intl.DateTimeFormat("es", { timeZone: CLINIC_TIME_ZONE, day: "numeric" });

function WeekChart({ week }: { week: DayBucket[] }) {
  const max = Math.max(...week.map((day) => day.count), 1); // Nunca 0: evita dividir por cero
  const total = week.reduce((sum, day) => sum + day.count, 0);

  return (
    <article className="rounded-2xl border border-border bg-background p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold">Tu semana</h2>
          <p className="text-xs text-muted">Citas pendientes y confirmadas, desde hoy</p>
        </div>
        <p className="text-sm text-muted">
          <span className="font-display text-2xl text-foreground">{total}</span> {total === 1 ? "cita" : "citas"}
        </p>
      </div>

      {/* Tabla accesible: el lector de pantalla lee "lunes 7: 3 citas" en vez de barras sin sentido. */}
      <ol className="mt-5 grid h-44 grid-cols-7 items-end gap-2 sm:gap-4">
        {week.map((day, index) => {
          const height = day.count === 0 ? 4 : Math.max((day.count / max) * 100, 12);
          const isToday = index === 0;
          return (
            <li key={day.key} className="group flex h-full flex-col items-center justify-end gap-2">
              <span className={`text-xs font-semibold tabular-nums ${day.count === 0 ? "text-muted/60" : ""}`}>{day.count}</span>
              <div className="flex w-full max-w-12 flex-1 items-end">
                <span
                  aria-hidden
                  className={`bar-grow w-full rounded-t-lg rounded-b-sm transition-[filter] group-hover:brightness-110 ${
                    day.count === 0 ? "bg-surface ring-1 ring-border" : isToday ? "bg-linear-to-t from-navy to-primary dark:from-primary dark:to-brand" : "bg-primary/25 dark:bg-brand/30"
                  }`}
                  style={{ height: `${height}%`, animationDelay: `${450 + index * 45}ms` }}
                />
              </div>
              <span className={`flex flex-col items-center text-[11px] leading-tight ${isToday ? "font-semibold text-brand" : "text-muted"}`}>
                <span className="capitalize">{isToday ? "Hoy" : weekdayFormat.format(day.day).replace(".", "")}</span>
                <span className="tabular-nums">{dayNumberFormat.format(day.day)}</span>
              </span>
              <span className="sr-only">
                {formatClinicDay(day.day)}: {day.count} {day.count === 1 ? "cita" : "citas"}
              </span>
            </li>
          );
        })}
      </ol>
    </article>
  );
}

// ---- LISTA DE CITAS ----
// Agrupa por DÍA de la clínica. Las citas ya llegan ordenadas: basta con abrir un grupo nuevo cada
// vez que cambia el día (un solo recorrido, sin ordenar de nuevo).
function GroupedByDay({ appointments, now }: { appointments: Appointment[]; now: Date }) {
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
          <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-wide text-muted uppercase">
            {formatClinicDay(group.day)}
            <span className="rounded-full bg-surface px-2 py-0.5 font-medium ring-1 ring-border">{group.items.length}</span>
            <span aria-hidden className="h-px flex-1 bg-border" />
          </h3>
          <AppointmentList appointments={group.items} now={now} />
        </section>
      ))}
    </div>
  );
}

// `now` llega desde arriba (una sola hora para toda la página): decide qué botones de estado se ven.
function AppointmentList({ appointments, now }: { appointments: Appointment[]; now: Date }) {
  return (
    <ul className="flex flex-col gap-3">
      {appointments.map((appointment) => (
        <AppointmentCard key={appointment.id} appointment={appointment} now={now} />
      ))}
    </ul>
  );
}

function AppointmentCard({ appointment, now }: { appointment: Appointment; now: Date }) {
  const pre = appointment.preConsultation;
  return (
    // Franja de color a la izquierda según el estado: se reconoce de un vistazo.
    // DOS PISOS, igual que la tarjeta del dueño: arriba SOLO la mascota y, enfrente, la hoja con el
    // día y la hora; abajo el estado, el dueño y el detalle (todo el ancho en móvil). Desde sm, el
    // dueño y el estado suben al encabezado y el detalle se alinea con el nombre.
    <li
      className={`rounded-xl border border-l-4 border-border bg-background p-4 transition-shadow hover:shadow-md hover:shadow-primary/5 sm:p-5 ${statusAccentClass[appointment.status]}`}
    >
      <div className="flex items-center gap-3 sm:items-start sm:gap-4">
        {/* En móvil la hoja va a la DERECHA (order-last) y la mascota a la izquierda; desde sm,
            a la izquierda (order-first). Solo cambia el orden visual: el HTML es el mismo. */}
        <div className="order-last sm:order-first">
          <DateTile date={appointment.scheduledAt} footer="time" />
        </div>

        <div className="flex min-w-0 flex-1 items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-base font-semibold">
              <span aria-hidden className="mr-1.5">{speciesEmoji[appointment.pet.species]}</span>
              {appointment.pet.name}
            </p>
            <p className="truncate text-sm text-muted">
              {speciesLabels[appointment.pet.species]}
              {appointment.pet.breed && ` · ${appointment.pet.breed}`}
            </p>
            <p className="mt-0.5 hidden text-sm text-muted sm:block">Dueño: {appointment.pet.owner.name}</p>
          </div>
          {/* El contenedor se oculta, no la píldora: badgeClass trae inline-flex, que chocaría con
              "hidden" (en Tailwind gana la clase que va después en el CSS, no la última escrita). */}
          <span className="hidden shrink-0 sm:block">
            <span className={`${badgeClass} ${statusBadgeClass[appointment.status]}`}>{statusLabels[appointment.status]}</span>
          </span>
        </div>
      </div>

      <div className="mt-4 sm:pl-20">
        {/* Solo móvil: estado y dueño, que en pantallas anchas van en el encabezado. */}
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 sm:hidden">
          <span className={`${badgeClass} ${statusBadgeClass[appointment.status]}`}>{statusLabels[appointment.status]}</span>
          <span className="text-sm text-muted">Dueño: {appointment.pet.owner.name}</span>
        </div>
        <p className="text-sm leading-relaxed">
          <span className="text-muted">Motivo: </span>
          {appointment.reason}
        </p>

        {pre ? (
          // <details> nativo: desplegable accesible sin JavaScript. Abierto de entrada si es grave.
          <details
            open={pre.urgency === "EMERGENCY" || pre.urgency === "HIGH"}
            className="group mt-4 rounded-xl bg-surface p-4 text-sm ring-1 ring-border"
          >
            <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 font-medium [&::-webkit-details-marker]:hidden">
              <span aria-hidden className="text-muted transition-transform group-open:rotate-90">
                ›
              </span>
              Pre-consulta
              <span className={`${badgeClass} ${urgencyBadgeClass[pre.urgency]}`}>{urgencyLabels[pre.urgency]}</span>
            </summary>
            <p className="mt-3 font-medium">{pre.chiefComplaint}</p>
            <p className="mt-1 leading-relaxed whitespace-pre-line text-muted">{pre.summary}</p>
            {pre.symptoms.length > 0 && (
              <ul className={`mt-4 ${chipListClass}`} aria-label="Síntomas">
                {pre.symptoms.map((symptom) => (
                  <li key={symptom} className={`${chipClass} bg-background`}>
                    {symptom}
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-xs leading-relaxed text-muted">
              {/* El origen sale de la columna aiModel (versión del cuestionario o modelo de IA). */}
              {pre.aiModel === QUESTIONNAIRE_VERSION
                ? "Respuestas del dueño al cuestionario. La urgencia la calcula el sistema; no es un diagnóstico."
                : "Generado por IA a partir de lo que contó el dueño. No es un diagnóstico."}
            </p>
          </details>
        ) : (
          <p className="mt-3 text-xs text-muted">Sin pre-consulta.</p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-border pt-4">
          <StatusButtons
            appointmentId={appointment.id}
            transitions={availableTransitionsAt(appointment.status, "VET", appointment.scheduledAt, now)}
          />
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
          <Link href={`/pets/${appointment.pet.id}`} className="link-underline inline-flex items-center gap-1.5 text-sm text-brand">
            <icons.history className="size-4" />
            Historial de {appointment.pet.name}
          </Link>
        </div>
      </div>
    </li>
  );
}

// Esqueleto mientras cargan los datos: misma forma que el panel, así la página no "salta".
function DashboardSkeleton() {
  return (
    <div aria-hidden className="flex animate-pulse flex-col gap-6">
      <div>
        <div className="h-4 w-40 rounded bg-surface" />
        <div className="mt-3 h-10 w-64 rounded-lg bg-surface" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-36 rounded-2xl bg-surface" />
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <div className="h-56 rounded-2xl bg-surface xl:col-span-2" />
        <div className="h-56 rounded-2xl bg-surface" />
      </div>
      <div className="h-64 rounded-2xl bg-surface" />
    </div>
  );
}
