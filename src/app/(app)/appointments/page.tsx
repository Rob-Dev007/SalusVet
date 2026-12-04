import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { icons } from "@/components/icons";
import { Countdown } from "@/components/live";
import { FormDisclosure, PageHeader } from "@/components/page-header";
import { availableTransitionsAt } from "@/domain/appointment-transitions";
import { formatClinicDay, formatClinicTime, hasStarted } from "@/lib/clinic-time";
import { badgeClass, buttonClass, chipClass, chipListClass } from "@/lib/ui";
import { listAppointmentsForOwner, listVets } from "@/server/appointments/appointment.service";
import { requireRole } from "@/server/auth/session";
import { listPetsByOwner } from "@/server/pets/pet.service";
import { DateTile } from "@/components/date-tile";
import { speciesEmoji, speciesLabels } from "../pets/labels";
import { BookAppointmentForm } from "./book-appointment-form";
import { statusAccentClass, statusBadgeClass, statusDescriptions, statusLabels } from "./labels";
import { StatusButtons } from "./status-buttons";

export const metadata: Metadata = { title: "Mis citas · SalusVet" };

export default function AppointmentsPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
      <PageHeader
        eyebrow="Agenda"
        title="Mis citas"
        description="Agenda una cita, completa la pre-consulta antes de ir y, después, revisa el diagnóstico y las indicaciones."
      />
      <Suspense fallback={<AppointmentsSkeleton />}>
        <AppointmentsContent />
      </Suspense>
    </main>
  );
}

type Appointment = Awaited<ReturnType<typeof listAppointmentsForOwner>>[number];

async function AppointmentsContent() {
  const user = await requireRole("OWNER");
  // Las tres consultas en PARALELO: no dependen unas de otras.
  const [appointments, pets, vets] = await Promise.all([listAppointmentsForOwner(user.id), listPetsByOwner(user.id), listVets()]);
  const now = new Date(); // UNA sola hora para toda la página: qué es "próxima", qué botones se ven

  // Próximas = activas y todavía no empezaron, de la más cercana a la más lejana (el servicio las
  // trae de la más nueva a la más vieja, por eso se invierte). El resto es historia.
  const isUpcoming = (a: Appointment) => (a.status === "PENDING" || a.status === "CONFIRMED") && !hasStarted(a.scheduledAt, now);
  const upcoming = appointments.filter(isUpcoming).reverse();
  const past = appointments.filter((a) => !isUpcoming(a));
  const next = upcoming[0];

  return (
    <>
      {next && (
        <div className="rise-in" style={{ animationDelay: "60ms" }}>
          <NextAppointment appointment={next} now={now} />
        </div>
      )}

      <div className="rise-in" style={{ animationDelay: "120ms" }}>
        {/* Sin citas por delante, agendar es lo que viene: el formulario sale abierto. */}
        <FormDisclosure title="Agendar una cita" hint="Elige mascota, veterinario y un turno libre" open={upcoming.length === 0 && pets.length > 0}>
          {pets.length === 0 ? (
            <p className="text-sm text-muted">
              Primero{" "}
              <Link href="/pets" className="link-underline font-medium text-brand">
                registra una mascota
              </Link>
              .
            </p>
          ) : (
            // Al Client Component le pasamos SOLO lo que necesita (id y nombre): ni pesos (Decimal,
            // que no se puede serializar), ni fechas, ni datos que no debe ver.
            <BookAppointmentForm pets={pets.map(({ id, name }) => ({ id, name }))} vets={vets} />
          )}
        </FormDisclosure>
      </div>

      {appointments.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
            <icons.calendar className="size-7" />
          </span>
          <p className="font-semibold">Todavía no agendaste citas</p>
          <p className="max-w-sm text-sm text-muted">Cuando agendes una, aparecerá aquí con su estado: pendiente, confirmada o atendida.</p>
        </div>
      ) : (
        <>
          <AppointmentSection title="Próximas" items={upcoming} now={now} empty="No tienes citas por delante." />
          <AppointmentSection title="Anteriores" items={past} now={now} empty="Aquí verás las citas que ya pasaron." />
        </>
      )}
    </>
  );
}

// ---- PRÓXIMA CITA: tarjeta destacada, igual que en el panel del veterinario ----
function NextAppointment({ appointment, now }: { appointment: Appointment; now: Date }) {
  return (
    <article className="relative overflow-hidden rounded-2xl bg-linear-to-br from-navy via-[#01467a] to-[#0a6bb0] p-5 text-white shadow-lg shadow-navy/25 sm:p-6">
      <span aria-hidden className="pointer-events-none absolute -top-24 -right-16 size-64 rounded-full border border-white/10" />
      <span aria-hidden className="pointer-events-none absolute -top-10 -right-2 size-36 rounded-full border border-white/10" />

      <div className="relative flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-semibold tracking-[0.14em] text-white/70 uppercase">Tu próxima cita</span>
        <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-300 opacity-75" />
            <span className="relative inline-flex size-2 rounded-full bg-emerald-300" />
          </span>
          <Countdown at={appointment.scheduledAt.toISOString()} now={now.toISOString()} />
        </span>
      </div>

      <div className="relative mt-4 flex flex-wrap items-end gap-x-6 gap-y-3">
        <p className="font-display text-5xl leading-none tabular-nums sm:text-6xl">{formatClinicTime(appointment.scheduledAt)}</p>
        <div className="pb-1">
          <p className="text-lg font-semibold">
            <span aria-hidden className="mr-1.5">{speciesEmoji[appointment.pet.species]}</span>
            {appointment.pet.name}
          </p>
          <p className="text-sm text-white/75 first-letter:uppercase">
            {formatClinicDay(appointment.scheduledAt)} · {appointment.vet?.name ?? "Veterinario por asignar"}
          </p>
        </div>
      </div>

      <div className="relative mt-5 flex flex-wrap items-center gap-x-3 gap-y-3">
        <span className={`${badgeClass} bg-white/15`}>{statusLabels[appointment.status]}</span>
        <span className="text-sm text-white/75">{statusDescriptions[appointment.status]}</span>
        {!appointment.preConsultation && (
          <Link
            href={`/appointments/${appointment.id}/pre-consultation`}
            className="group ml-auto inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-navy shadow-sm hover:-translate-y-px hover:shadow-md"
          >
            Completar pre-consulta
            <icons.arrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        )}
      </div>
    </article>
  );
}

function AppointmentSection({ title, items, now, empty }: { title: string; items: Appointment[]; now: Date; empty: string }) {
  return (
    <section aria-label={title} className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <h2 className="text-base font-semibold">{title}</h2>
        <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-medium ring-1 ring-border">{items.length}</span>
        <span aria-hidden className="h-px flex-1 bg-border" />
      </div>
      {items.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted">{empty}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((appointment) => (
            <AppointmentCard key={appointment.id} appointment={appointment} now={now} />
          ))}
        </ul>
      )}
    </section>
  );
}


function AppointmentCard({ appointment, now }: { appointment: Appointment; now: Date }) {
  const started = hasStarted(appointment.scheduledAt, now);
  // VENCIDA: quedó PENDIENTE y la hora ya pasó (la clínica no llegó a confirmarla). Decir
  // "Pendiente" en algo que ya no va a pasar confunde: el dueño esperaría una confirmación.
  const expired = appointment.status === "PENDING" && started;
  const symptoms = appointment.preConsultation?.symptoms ?? [];
  const canPreConsult = (appointment.status === "PENDING" || appointment.status === "CONFIRMED") && !started;
  const transitions = availableTransitionsAt(appointment.status, "OWNER", appointment.scheduledAt, now);
  const badge = `${badgeClass} ${expired ? statusBadgeClass.CANCELLED : statusBadgeClass[appointment.status]}`;
  const badgeText = expired ? "Vencida" : statusLabels[appointment.status];
  const when = (
    <>
      <span className="sr-only first-letter:uppercase">{formatClinicDay(appointment.scheduledAt)}, </span>
      {formatClinicTime(appointment.scheduledAt)} · {appointment.vet?.name ?? "Veterinario por asignar"}
    </>
  );

  return (
    // DOS PISOS.
    //   · Arriba, SOLO la mascota (nombre, especie y raza) y, enfrente, la hoja de calendario.
    //   · Abajo, todo lo demás: estado, hora, veterinario, motivo, síntomas y acciones. En móvil usa
    //     todo el ancho; desde sm, la hora y el estado suben al encabezado (hay espacio) y el detalle
    //     se alinea con el nombre (pl-20 = ancho de la hoja + separación).
    <li
      className={`rounded-2xl border border-l-4 border-border bg-background p-4 shadow-sm transition-shadow hover:shadow-md hover:shadow-primary/5 sm:p-5 ${
        expired ? "border-l-border" : statusAccentClass[appointment.status]
      }`}
    >
      <div className="flex items-center gap-3 sm:items-start sm:gap-4">
        {/* En móvil la hoja va a la DERECHA (order-last) y la mascota a la izquierda; desde sm,
            a la izquierda (order-first). Solo cambia el orden visual: el HTML es el mismo. */}
        <div className="order-last sm:order-first">
          <DateTile date={appointment.scheduledAt} dim={started} />
        </div>

        <div className="flex min-w-0 flex-1 items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold">
              <span aria-hidden className="mr-1.5">{speciesEmoji[appointment.pet.species]}</span>
              {appointment.pet.name}
            </h3>
            <p className="truncate text-sm text-muted">
              {speciesLabels[appointment.pet.species]}
              {appointment.pet.breed && ` · ${appointment.pet.breed}`}
            </p>
            <p className="mt-0.5 hidden text-sm text-muted sm:block">{when}</p>
          </div>
          {/* Se oculta el contenedor, no la píldora (su inline-flex chocaría con "hidden"). */}
          <span className="hidden shrink-0 sm:block">
            <span className={badge}>{badgeText}</span>
          </span>
        </div>
      </div>

      <div className="mt-4 sm:pl-20">
        {/* Solo móvil: estado y hora, que en pantallas anchas van en el encabezado. */}
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 sm:hidden">
          <span className={badge}>{badgeText}</span>
          <span className="text-sm text-muted">{when}</span>
        </div>
        <p className="text-sm leading-relaxed">
          <span className="text-muted">Motivo: </span>
          {appointment.reason}
        </p>
        {symptoms.length > 0 && (
          <ul className={`mt-3 ${chipListClass}`} aria-label="Síntomas reportados en la pre-consulta">
            {symptoms.map((symptom) => (
              <li key={symptom} className={`${chipClass} bg-surface`}>
                {symptom}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs leading-relaxed text-muted">
          {expired ? "La clínica no confirmó esta cita antes de la hora. Si todavía la necesitas, agenda otra." : statusDescriptions[appointment.status]}
        </p>

        {(appointment.clinicalRecord || appointment.preConsultation || canPreConsult || transitions.length > 0) && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
            {/* Después de la consulta, lo que más le importa al dueño: qué tiene y qué hacer. */}
            {appointment.clinicalRecord && (
              <Link href={`/pets/${appointment.pet.id}`} className={buttonClass("primary", "sm")}>
                Ver diagnóstico e indicaciones
                <icons.arrowRight className="size-3.5" />
              </Link>
            )}
            {appointment.preConsultation ? (
              <Link href={`/appointments/${appointment.id}/pre-consultation`} className={buttonClass("secondary", "sm")}>
                Ver pre-consulta enviada ✓
              </Link>
            ) : (
              canPreConsult && (
                <Link href={`/appointments/${appointment.id}/pre-consultation`} className={buttonClass("soft", "sm")}>
                  Completar pre-consulta
                  <icons.arrowRight className="size-3.5" />
                </Link>
              )
            )}
            <StatusButtons appointmentId={appointment.id} transitions={transitions} />
          </div>
        )}
      </div>
    </li>
  );
}

function AppointmentsSkeleton() {
  return (
    <div aria-hidden className="flex animate-pulse flex-col gap-6">
      <div className="h-44 rounded-2xl bg-surface" />
      <div className="h-[72px] rounded-2xl bg-surface" />
      {[0, 1].map((i) => (
        <div key={i} className="h-36 rounded-2xl bg-surface" />
      ))}
    </div>
  );
}
