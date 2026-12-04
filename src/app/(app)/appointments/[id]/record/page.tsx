import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { addClinicDays, clinicDayKey, formatClinicDateTime, startOfClinicDay } from "@/lib/clinic-time";
import { requireRole } from "@/server/auth/session";
import { getRecordContext } from "@/server/clinical-records/clinical-record.service";
import { DomainError } from "@/server/shared/errors";
import { speciesLabels } from "../../../pets/labels";
import { RecordCard } from "../../../pets/[id]/record-card";
import { urgencyBadgeClass, urgencyLabels } from "../../labels";
import { RecordForm, type RecordFormValues } from "./record-form";
import { badgeClass } from "@/lib/ui";

export const metadata: Metadata = { title: "Ficha clínica · SalusVet" };

export default function RecordPage({ params }: PageProps<"/appointments/[id]/record">) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <Link href="/agenda" className="link-underline text-sm text-brand">
        ← Panel
      </Link>
      <h1 className="mt-2 font-display text-3xl sm:text-4xl">Ficha clínica</h1>
      <Suspense fallback={<p className="mt-6 text-sm text-muted">Cargando…</p>}>
        <RecordContent params={params} />
      </Suspense>
    </main>
  );
}

async function RecordContent({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("VET");
  const { id } = await params;

  let context;
  try {
    context = await getRecordContext(user, id);
  } catch (error) {
    if (error instanceof DomainError && error.code === "NOT_FOUND") notFound();
    throw error;
  }
  const { appointment, access } = context;
  const { pet } = appointment;
  const record = appointment.clinicalRecord;

  return (
    <>
      {/* Contexto del paciente: el vet no debería tener que abrir otra pestaña para recordarlo. */}
      <section className="mt-4 rounded-xl border border-border bg-surface p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-lg font-semibold">
              {pet.name} <span className="font-normal text-muted">· {speciesLabels[pet.species]}{pet.breed ? `, ${pet.breed}` : ""}</span>
            </p>
            <p className="text-sm text-muted">
              Dueño: {pet.owner.name} · {formatClinicDateTime(appointment.scheduledAt)}
            </p>
          </div>
          <Link href={`/pets/${pet.id}`} className="link-underline text-sm font-medium text-brand">
            Ver historial completo →
          </Link>
        </div>
        <p className="mt-3 text-sm">
          <span className="text-muted">Motivo: </span>
          {appointment.reason}
        </p>
        {appointment.preConsultation && (
          <p className="mt-2 text-sm">
            <span className="text-muted">Pre-consulta: </span>
            <span className={`mr-1 ${badgeClass} ${urgencyBadgeClass[appointment.preConsultation.urgency]}`}>
              {urgencyLabels[appointment.preConsultation.urgency]}
            </span>
            {appointment.preConsultation.chiefComplaint}
          </p>
        )}
        {pet.notes && (
          <p className="mt-2 text-sm">
            <span className="text-muted">Notas del dueño: </span>
            {pet.notes}
          </p>
        )}
      </section>

      <div className="mt-8">
        {access.mode === "denied" ? (
          <p className="rounded-xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted">{access.reason}</p>
        ) : access.mode === "read" && record ? (
          // Ficha de otro vet: se lee, no se edita.
          <>
            <p className="mb-4 text-sm text-muted">Esta ficha la escribió {record.author.name}. Solo su autor puede editarla.</p>
            <RecordCard record={record} view="vet" />
          </>
        ) : (
          <RecordForm
            appointmentId={appointment.id}
            isEdit={access.mode === "edit"}
            minCheckup={clinicDayKey(addClinicDays(startOfClinicDay(), 1))}
            initial={
              record
                ? toFormValues(record)
                : // Ficha nueva: el peso arranca con el último conocido de la mascota (el vet lo confirma o corrige).
                  { weightKg: pet.weightKg ? decimalText(pet.weightKg) : undefined }
            }
          />
        )}
      </div>
    </>
  );
}

// Decimal de Prisma → texto con COMA, como lo escribe el vet ("12,5").
const decimalText = (value: { toString(): string }) => value.toString().replace(".", ",");

// Ficha guardada → valores de texto para los defaultValue del formulario.
function toFormValues(record: NonNullable<Awaited<ReturnType<typeof getRecordContext>>["appointment"]["clinicalRecord"]>): RecordFormValues {
  return {
    weightKg: record.weightKg ? decimalText(record.weightKg) : undefined,
    temperatureC: record.temperatureC ? decimalText(record.temperatureC) : undefined,
    heartRate: record.heartRate?.toString(),
    respiratoryRate: record.respiratoryRate?.toString(),
    anamnesis: record.anamnesis ?? undefined,
    physicalExam: record.physicalExam ?? undefined,
    musculoskeletalSystem: record.musculoskeletalSystem ?? undefined,
    nervousSystem: record.nervousSystem ?? undefined,
    internalNotes: record.internalNotes ?? undefined,
    presumptiveDiagnosis: record.presumptiveDiagnosis ?? undefined,
    definitiveDiagnosis: record.definitiveDiagnosis ?? undefined,
    treatment: record.treatment ?? undefined,
    instructions: record.instructions ?? undefined,
    // Columna DATE guardada como medianoche UTC → "AAAA-MM-DD" (lo que entiende <input type="date">).
    nextCheckup: record.nextCheckup?.toISOString().slice(0, 10),
  };
}
