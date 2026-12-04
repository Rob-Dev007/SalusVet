import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { OWNER_VISIBLE_FIELDS, recordAccess } from "@/domain/clinical-record";
import { clinicDayKey } from "@/lib/clinic-time";
import { prisma } from "@/lib/prisma";
import type { CurrentUser } from "../auth/session";
import { DomainError } from "../shared/errors";
import type { ClinicalRecordInput } from "./clinical-record.schemas";

// ---------------------------------------------------------------------------------------------
// QUÉ SE LEE DE CADA FICHA, según quién mira.
// ---------------------------------------------------------------------------------------------
const vetRecordSelect = {
  id: true,
  weightKg: true,
  temperatureC: true,
  heartRate: true,
  respiratoryRate: true,
  anamnesis: true,
  physicalExam: true,
  musculoskeletalSystem: true,
  nervousSystem: true,
  internalNotes: true,
  presumptiveDiagnosis: true,
  definitiveDiagnosis: true,
  treatment: true,
  instructions: true,
  nextCheckup: true,
  createdAt: true,
  updatedAt: true,
  author: { select: { name: true } },
  appointment: { select: { id: true, scheduledAt: true, reason: true } },
} as const satisfies Prisma.ClinicalRecordSelect;

// Para el DUEÑO: se ARMA desde OWNER_VISIBLE_FIELDS (domain/). El examen y las notas internas no
// están en el select → Postgres ni siquiera los devuelve → imposible que lleguen a su navegador.
// (Filtrar DESPUÉS de leer, en el componente, sería frágil: basta un descuido para enviarlos.)
const ownerRecordSelect = {
  id: true,
  ...(Object.fromEntries(OWNER_VISIBLE_FIELDS.map((field) => [field, true])) as Record<
    (typeof OWNER_VISIBLE_FIELDS)[number],
    true
  >),
  createdAt: true,
  updatedAt: true,
  author: { select: { name: true } },
  appointment: { select: { id: true, scheduledAt: true, reason: true } },
} as const satisfies Prisma.ClinicalRecordSelect;

export type VetRecord = Prisma.ClinicalRecordGetPayload<{ select: typeof vetRecordSelect }>;
export type OwnerRecord = Prisma.ClinicalRecordGetPayload<{ select: typeof ownerRecordSelect }>;

// ---------------------------------------------------------------------------------------------
// LECTURA: la cita + su ficha (si existe) para la página del formulario. Solo veterinarios.
// ---------------------------------------------------------------------------------------------
export async function getRecordContext(user: CurrentUser, appointmentId: string) {
  if (user.role !== "VET") throw new DomainError("NOT_FOUND", "Cita no encontrada");

  const appointment = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    select: {
      id: true,
      scheduledAt: true,
      reason: true,
      status: true,
      vetId: true,
      pet: {
        select: { id: true, name: true, species: true, breed: true, weightKg: true, notes: true, owner: { select: { name: true } } },
      },
      preConsultation: { select: { urgency: true, chiefComplaint: true, summary: true } },
      clinicalRecord: { select: { ...vetRecordSelect, authorId: true } },
    },
  });
  if (!appointment) throw new DomainError("NOT_FOUND", "Cita no encontrada");

  const access = recordAccess(
    { status: appointment.status, vetId: appointment.vetId, recordAuthorId: appointment.clinicalRecord?.authorId ?? null },
    user.id,
  );
  return { appointment, access };
}

// ---------------------------------------------------------------------------------------------
// CASO DE USO: el vet guarda la ficha (la crea o, si es su autor, la corrige).
// ---------------------------------------------------------------------------------------------
export async function saveClinicalRecord(user: CurrentUser, input: ClinicalRecordInput) {
  if (user.role !== "VET") throw new DomainError("FORBIDDEN", "Solo los veterinarios llenan fichas clínicas");

  const { appointmentId, nextCheckup, ...fields } = input;
  // undefined → null. En un UPDATE de Prisma, undefined significa "no lo toques": si el vet BORRA el
  // tratamiento al editar, Zod lo deja en undefined y el texto viejo seguiría guardado. null sí lo vacía.
  const data = {
    weightKg: fields.weightKg ?? null,
    temperatureC: fields.temperatureC ?? null,
    heartRate: fields.heartRate ?? null,
    respiratoryRate: fields.respiratoryRate ?? null,
    anamnesis: fields.anamnesis ?? null,
    physicalExam: fields.physicalExam ?? null,
    musculoskeletalSystem: fields.musculoskeletalSystem ?? null,
    nervousSystem: fields.nervousSystem ?? null,
    internalNotes: fields.internalNotes ?? null,
    presumptiveDiagnosis: fields.presumptiveDiagnosis ?? null,
    definitiveDiagnosis: fields.definitiveDiagnosis ?? null,
    treatment: fields.treatment ?? null,
    instructions: fields.instructions ?? null,
    // Columna DATE (sin hora): medianoche UTC del día elegido, como Pet.birthDate.
    nextCheckup: nextCheckup ? new Date(`${nextCheckup}T00:00:00Z`) : null,
  } satisfies Omit<Prisma.ClinicalRecordUncheckedCreateInput, "appointmentId" | "authorId">;

  return prisma.$transaction(async (tx) => {
    // Se lee DENTRO de la transacción: la decisión (crear o editar) se toma con datos frescos.
    const appointment = await tx.appointment.findUnique({
      where: { id: appointmentId },
      select: {
        status: true,
        vetId: true,
        scheduledAt: true,
        petId: true,
        pet: { select: { name: true } },
        clinicalRecord: { select: { id: true, authorId: true } },
      },
    });
    if (!appointment) throw new DomainError("NOT_FOUND", "Cita no encontrada");

    const access = recordAccess(
      { status: appointment.status, vetId: appointment.vetId, recordAuthorId: appointment.clinicalRecord?.authorId ?? null },
      user.id,
    );
    if (access.mode === "denied") throw new DomainError("FORBIDDEN", access.reason);
    if (access.mode === "read") throw new DomainError("FORBIDDEN", "Solo el autor puede editar esta ficha");

    try {
      if (access.mode === "create") {
        await tx.clinicalRecord.create({ data: { ...data, appointmentId, authorId: user.id } });
      } else {
        await tx.clinicalRecord.update({ where: { appointmentId }, data });
      }
    } catch (error) {
      // P2002: dos pestañas guardaron la ficha a la vez y la otra ganó. El @unique lo impidió.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new DomainError("CONFLICT", "Esta ficha acaba de guardarse en otra pestaña. Recarga la página.");
      }
      throw error;
    }

    // El peso de la ficha actualiza el de la mascota... solo si es su consulta MÁS RECIENTE. Si el vet
    // corrige una ficha de hace un año, ese peso viejo no debe pisar el actual.
    if (fields.weightKg !== undefined) {
      const newer = await tx.appointment.count({
        where: { petId: appointment.petId, status: "ATTENDED", scheduledAt: { gt: appointment.scheduledAt } },
      });
      if (newer === 0) await tx.pet.update({ where: { id: appointment.petId }, data: { weightKg: fields.weightKg } });
    }

    return { petName: appointment.pet.name, created: access.mode === "create" };
  });
}

// ---------------------------------------------------------------------------------------------
// LECTURA: historial clínico de una mascota.
//   · VET: cualquier mascota (la clínica comparte el historial), ficha completa.
//   · OWNER: solo SUS mascotas, campos visibles para el dueño.
//   · Otro caso: como si no existiera (NOT_FOUND), sin revelar si la mascota existe.
// ---------------------------------------------------------------------------------------------
export async function getPetHistory(user: CurrentUser, petId: string) {
  const isVet = user.role === "VET";
  if (!isVet && user.role !== "OWNER") throw new DomainError("NOT_FOUND", "Mascota no encontrada");

  const pet = await prisma.pet.findFirst({
    // El filtro de dueño va EN LA CONSULTA (no se compara después): una mascota ajena simplemente
    // no se encuentra. Es el mismo patrón que evita IDOR en el resto de la app.
    where: { id: petId, deletedAt: null, ...(isVet ? {} : { ownerId: user.id }) },
    select: {
      id: true,
      name: true,
      species: true,
      breed: true,
      sex: true,
      birthDate: true,
      weightKg: true,
      notes: true,
      owner: { select: { name: true } },
    },
  });
  if (!pet) throw new DomainError("NOT_FOUND", "Mascota no encontrada");

  const where = { appointment: { petId } };
  const orderBy = { appointment: { scheduledAt: "desc" } } as const; // Lo más reciente primero

  if (isVet) {
    const records = await prisma.clinicalRecord.findMany({ where, orderBy, select: vetRecordSelect });
    return { view: "vet" as const, pet, records };
  }
  const records = await prisma.clinicalRecord.findMany({ where, orderBy, select: ownerRecordSelect });
  // pet.notes sí se devuelve al dueño: son las notas que ÉL escribió al registrar a su mascota.
  return { view: "owner" as const, pet, records };
}

// Día de la clínica de hoy, "2026-12-02": para validar que el próximo control sea futuro.
export const clinicTodayKey = () => clinicDayKey(new Date());
