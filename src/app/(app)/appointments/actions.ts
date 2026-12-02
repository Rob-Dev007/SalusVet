"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireRole, requireUser } from "@/server/auth/session";
import {
  BookAppointmentSchema,
  ChangeAppointmentStatusSchema,
} from "@/server/appointments/appointment.schemas";
import { bookAppointment, changeAppointmentStatus } from "@/server/appointments/appointment.service";
import type { ActionState } from "@/lib/action-state";
import { DomainError } from "@/server/shared/errors";
import { transitionSuccess } from "./labels";

export type BookAppointmentState = ActionState<{ id: string }>;
export type ChangeStatusState = ActionState;

const formValues = (formData: FormData) =>
  Object.fromEntries(
    [...formData.entries()].filter(
      (entry): entry is [string, string] => typeof entry[1] === "string" && !entry[0].startsWith("$ACTION"),
    ),
  );

export async function bookAppointmentAction(
  _prev: BookAppointmentState,
  formData: FormData,
): Promise<BookAppointmentState> {
  const values = formValues(formData);
  // El formulario envía fecha y turno por separado; el schema espera un solo "2026-11-27T16:00".
  // Si falta alguno no lo armamos: así Zod responde "Elige fecha y hora" en vez de "inválida".
  const scheduledAt = values.date && values.time ? `${values.date}T${values.time}` : undefined;
  try {
    const user = await requireRole("OWNER");

    const parsed = BookAppointmentSchema.safeParse({ ...values, scheduledAt });
    if (!parsed.success) {
      return {
        status: "error",
        message: "Revisa los campos marcados",
        fieldErrors: z.flattenError(parsed.error).fieldErrors,
        values,
      };
    }

    const appointment = await bookAppointment(user.id, parsed.data);
    refresh();
    return {
      status: "success",
      // Título corto para el aviso emergente; el detalle ("te avisaremos…") lo pone el formulario.
      message: `Cita solicitada para ${appointment.pet.name}`,
      data: { id: appointment.id },
    };
  } catch (error) {
    if (error instanceof DomainError) return { status: "error", message: error.message, values };
    throw error; // Incluye el redirect() de requireRole: Next lo maneja
  }
}

// Usada por dueños (cancelar) y vets (confirmar, atender...). El servicio decide qué puede cada uno.
export async function changeAppointmentStatusAction(
  _prev: ChangeStatusState,
  formData: FormData,
): Promise<ChangeStatusState> {
  try {
    const user = await requireUser();

    const parsed = ChangeAppointmentStatusSchema.safeParse(formValues(formData));
    if (!parsed.success) return { status: "error", message: "Acción no válida" };

    await changeAppointmentStatus(user, parsed.data);
    refresh();
    return { status: "success", message: transitionSuccess[parsed.data.to], data: undefined };
  } catch (error) {
    if (error instanceof DomainError) return { status: "error", message: error.message };
    throw error;
  }
}
