"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import type { ActionState } from "@/lib/action-state";
import { requireRole } from "@/server/auth/session";
import { ClinicalRecordSchema, nextCheckupError } from "@/server/clinical-records/clinical-record.schemas";
import { clinicTodayKey, saveClinicalRecord } from "@/server/clinical-records/clinical-record.service";
import { DomainError } from "@/server/shared/errors";

export type SaveRecordState = ActionState;

// EL PORTERO de la ficha clínica: autentica, valida y traduce. Las REGLAS (quién puede crear o
// editar) viven en domain/clinical-record.ts y las aplica el servicio, dentro de una transacción.
export async function saveClinicalRecordAction(_prev: SaveRecordState, formData: FormData): Promise<SaveRecordState> {
  const values = Object.fromEntries(
    [...formData.entries()].filter(
      (entry): entry is [string, string] => typeof entry[1] === "string" && !entry[0].startsWith("$ACTION"),
    ),
  );

  try {
    const user = await requireRole("VET");

    const parsed = ClinicalRecordSchema.safeParse(values);
    const fieldErrors = parsed.success ? {} : z.flattenError(parsed.error).fieldErrors;
    // La regla del próximo control necesita "hoy" en la clínica: va aparte, pero sus errores se
    // muestran JUNTO a los demás (el vet corrige todo de una vez, no de a uno por envío).
    // Ojo: se revisa con lo ENVIADO, no con parsed.data. Si otro campo falla, parsed.data no existe
    // y esta regla se saltaba: el vet corregía la temperatura y recién ENTONCES le avisábamos de la fecha.
    const sentCheckup = /^\d{4}-\d{2}-\d{2}$/.test(values.nextCheckup ?? "") ? values.nextCheckup : undefined;
    const checkupError = nextCheckupError(sentCheckup, clinicTodayKey());
    if (checkupError) fieldErrors.nextCheckup = [checkupError];

    if (!parsed.success || checkupError) {
      return { status: "error", message: "Revisa los campos marcados", fieldErrors, values };
    }

    const { petName, created } = await saveClinicalRecord(user, parsed.data);
    refresh(); // La página vuelve a leer la ficha: ahora se muestra en modo "editar"
    return { status: "success", message: created ? `Ficha de ${petName} guardada` : `Ficha de ${petName} actualizada`, data: undefined };
  } catch (error) {
    if (error instanceof DomainError) return { status: "error", message: error.message, values };
    throw error; // Incluye el redirect() de requireRole: Next lo maneja
  }
}
