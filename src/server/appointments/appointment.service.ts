import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { CurrentUser } from "../auth/session";
import { DomainError } from "../shared/errors";
import type { BookAppointmentInput, ChangeAppointmentStatusInput } from "./appointment.schemas";
import { type AppointmentActor, canTransition, timeBlockReason } from "@/domain/appointment-transitions";
import { ACTIVE_STATUSES, type ViewFilter, dayProgress, summaryRanges, weekBuckets } from "@/domain/vet-dashboard";
import { addClinicDays } from "@/lib/clinic-time";

const appointmentSelect = {
  id: true,
  scheduledAt: true,
  reason: true,
  status: true,
  pet: { select: { id: true, name: true, species: true, breed: true, owner: { select: { name: true } } } },
  vet: { select: { id: true, name: true } },
  // Relación 1:1 opcional: null si el dueño aún no hizo la pre-consulta.
  preConsultation: { select: { urgency: true, chiefComplaint: true, summary: true, symptoms: true, aiModel: true } },
  // Solo el id: para saber SI hay ficha (botón "Llenar ficha" o "Ver ficha"). Su contenido se lee
  // en otra consulta, con permisos según quién mira.
  clinicalRecord: { select: { id: true } },
} as const;

// P2002 = Prisma tradujo una violación de UNIQUE de Postgres.
const isUniqueViolation = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";

// ---------------------------------------------------------------------------------------------
// CASO DE USO: un dueño agenda una cita.
// ---------------------------------------------------------------------------------------------
export async function bookAppointment(ownerId: string, input: BookAppointmentInput) {
  // petId viene del formulario → verificamos que la mascota sea DE ESTE DUEÑO.
  // Si no lo es, respondemos "no encontrada" (no "no es tuya"): no confirmamos que exista.
  const pet = await prisma.pet.findFirst({
    where: { id: input.petId, ownerId, deletedAt: null },
    select: { id: true },
  });
  if (!pet) throw new DomainError("NOT_FOUND", "Mascota no encontrada");

  // vetId también viene del formulario → ¿es de verdad un veterinario activo?
  const vet = await prisma.user.findFirst({
    where: { id: input.vetId, role: "VET", deletedAt: null },
    select: { id: true },
  });
  if (!vet) throw new DomainError("NOT_FOUND", "Veterinario no encontrado");

  try {
    return await prisma.$transaction(async (tx) => {
      // DOBLE RESERVA: no preguntamos antes "¿está libre?" (entre la pregunta y el INSERT otro
      // dueño podría ganarnos el turno). Insertamos directamente y dejamos que Postgres decida:
      // el índice único parcial (vetId, scheduledAt) para citas activas rechaza al segundo.
      // La comprobación y la escritura son UNA operación atómica dentro de la base.
      const appointment = await tx.appointment.create({
        data: { petId: pet.id, vetId: vet.id, scheduledAt: input.scheduledAt, reason: input.reason },
        select: appointmentSelect,
      });

      // Primera fila del historial: nace en PENDING, la creó el dueño.
      await tx.appointmentStatusChange.create({
        data: { appointmentId: appointment.id, fromStatus: null, toStatus: "PENDING", changedById: ownerId },
      });

      return appointment;
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new DomainError("CONFLICT", "Ese horario acaba de ser reservado. Elige otro turno.");
    }
    throw error;
  }
}

// ---------------------------------------------------------------------------------------------
// CASO DE USO: alguien cambia el estado de una cita (confirmar, cancelar, atender, no show).
// ---------------------------------------------------------------------------------------------
export async function changeAppointmentStatus(user: CurrentUser, input: ChangeAppointmentStatusInput) {
  return prisma.$transaction(async (tx) => {
    const appointment = await tx.appointment.findUnique({
      where: { id: input.appointmentId },
      select: { status: true, scheduledAt: true, vetId: true, pet: { select: { ownerId: true } } },
    });

    // ¿Qué RELACIÓN tiene este usuario con ESTA cita? (no basta con su rol global)
    let actor: AppointmentActor | null = null;
    if (appointment?.pet.ownerId === user.id) actor = "OWNER";
    else if (user.role === "VET" && appointment?.vetId === user.id) actor = "VET";

    // Sin relación = como si la cita no existiera. Un vet no puede tocar la agenda de otro vet.
    if (!appointment || !actor) throw new DomainError("NOT_FOUND", "Cita no encontrada");

    const from = appointment.status;
    if (!canTransition(from, input.to, actor)) {
      throw new DomainError("INVALID_TRANSITION", "Esa acción no está disponible para esta cita");
    }
    // CUÁNDO: confirmar una cita que ya pasó, cancelarla (dueño) después de la hora, o marcar
    // "no se presentó" antes de la hora. Mensaje específico: aquí sí sirve saber el porqué.
    const blocked = timeBlockReason(input.to, actor, appointment.scheduledAt, new Date());
    if (blocked) throw new DomainError("INVALID_TRANSITION", blocked);

    // La guarda va en el WHERE (lo vimos en la Fase 1): solo actualiza si SIGUE en el estado que
    // leímos. Si otro usuario la cambió en este instante, count = 0 y abortamos.
    const { count } = await tx.appointment.updateMany({
      where: { id: input.appointmentId, status: from },
      data: { status: input.to },
    });
    if (count === 0) {
      throw new DomainError("CONFLICT", "La cita cambió mientras tanto. Recarga la página.");
    }

    // Auditoría: quién, cuándo, de qué a qué. Si esto falla, el UPDATE se deshace (ROLLBACK).
    await tx.appointmentStatusChange.create({
      data: { appointmentId: input.appointmentId, fromStatus: from, toStatus: input.to, changedById: user.id },
    });
  });
}

// ---------------------------------------------------------------------------------------------
// LECTURAS
// ---------------------------------------------------------------------------------------------
export async function listAppointmentsForOwner(ownerId: string) {
  return prisma.appointment.findMany({
    where: { pet: { ownerId } }, // Filtro por relación: solo citas de MIS mascotas
    orderBy: { scheduledAt: "desc" },
    select: appointmentSelect,
  });
}

// PANEL DEL VET: las citas de UNA vista. El filtro (rango, estados, orden) lo decide domain/; aquí
// solo se traduce a Prisma. `vetId` sale de la sesión: un vet nunca ve la agenda de otro.
export async function listVetAppointments(vetId: string, filter: ViewFilter) {
  return prisma.appointment.findMany({
    where: {
      vetId,
      scheduledAt: { gte: filter.from, lt: filter.to }, // undefined = sin ese límite (Prisma lo omite)
      status: filter.statuses ? { in: [...filter.statuses] } : undefined,
    },
    orderBy: { scheduledAt: filter.order },
    take: filter.limit,
    select: appointmentSelect,
  });
}

// PANEL DEL VET: los números de las tarjetas de resumen (una consulta count por tarjeta).
// count() en vez de traer las filas: Postgres cuenta y devuelve UN número, no cientos de citas.
// Promise.all: las cuatro consultas van en PARALELO (con la BD lejos, en serie serían 4 viajes).
export async function getVetSummary(vetId: string, todayStart: Date) {
  const { today, nextWeek, last30Days } = summaryRanges(todayStart);
  const active = { in: [...ACTIVE_STATUSES] };
  const [todayCount, pendingCount, nextWeekCount, attendedCount] = await Promise.all([
    prisma.appointment.count({ where: { vetId, status: active, scheduledAt: { gte: today.from, lt: today.to } } }),
    prisma.appointment.count({ where: { vetId, status: "PENDING", scheduledAt: { gte: todayStart } } }),
    prisma.appointment.count({ where: { vetId, status: active, scheduledAt: { gte: nextWeek.from, lt: nextWeek.to } } }),
    prisma.appointment.count({ where: { vetId, status: "ATTENDED", scheduledAt: { gte: last30Days.from, lt: last30Days.to } } }),
  ]);
  return { today: todayCount, pending: pendingCount, nextWeek: nextWeekCount, attended30: attendedCount };
}

// PANEL DEL VET: lo que da "vida" al panel, en UNA ida a la BD (tres consultas en paralelo).
//   · next:  la próxima cita activa desde AHORA (no desde medianoche: la de las 08:00 ya pasó).
//   · today: cuántas citas de hoy hay en cada estado → barra de progreso del día.
//   · week:  solo las FECHAS de las citas activas de los próximos 7 días → gráfico de barras.
export async function getVetInsights(vetId: string, todayStart: Date, now = new Date()) {
  const { today } = summaryRanges(todayStart);
  const weekEnd = addClinicDays(todayStart, 7);
  const active = { in: [...ACTIVE_STATUSES] };

  const [next, todayByStatus, weekDates] = await Promise.all([
    prisma.appointment.findFirst({
      where: { vetId, status: active, scheduledAt: { gte: now } },
      orderBy: { scheduledAt: "asc" },
      select: appointmentSelect,
    }),
    // groupBy: Postgres agrupa y cuenta (GROUP BY status). Llegan 5 filas como mucho, no las citas.
    prisma.appointment.groupBy({
      by: ["status"],
      where: { vetId, scheduledAt: { gte: today.from, lt: today.to } },
      _count: { _all: true },
    }),
    prisma.appointment.findMany({
      where: { vetId, status: active, scheduledAt: { gte: todayStart, lt: weekEnd } },
      select: { scheduledAt: true },
    }),
  ]);

  return {
    next,
    today: dayProgress(Object.fromEntries(todayByStatus.map((row) => [row.status, row._count._all]))),
    week: weekBuckets(todayStart, weekDates.map((row) => row.scheduledAt)),
  };
}

// Insignia del menú lateral ("Panel · 3"): solicitudes que esperan respuesta. Un solo count.
export async function countPendingForVet(vetId: string, todayStart: Date) {
  return prisma.appointment.count({ where: { vetId, status: "PENDING", scheduledAt: { gte: todayStart } } });
}

export async function listVets() {
  return prisma.user.findMany({
    where: { role: "VET", deletedAt: null },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
}
