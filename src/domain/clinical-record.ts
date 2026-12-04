// REGLAS DE LA FICHA CLÍNICA, como lógica pura (sin BD ni framework).
// El servidor las usa para AUTORIZAR y la interfaz para decidir qué botón mostrar ("Llenar ficha",
// "Editar ficha" o solo "Ver ficha"): una sola fuente de verdad, igual que la máquina de estados.
import type { AppointmentStatus } from "@/generated/prisma/enums";

export type RecordAccess =
  | { mode: "create" } //                Puede llenar la ficha (todavía no existe)
  | { mode: "edit" } //                  Puede editar la ficha (es su autor)
  | { mode: "read" } //                  Puede verla, no tocarla (es de otro vet)
  | { mode: "denied"; reason: string }; // No puede ni crearla

export function recordAccess(
  appointment: { status: AppointmentStatus; vetId: string | null; recordAuthorId: string | null },
  userId: string,
): RecordAccess {
  // Si la ficha ya existe, manda la AUTORÍA: solo quien la escribió la corrige. Otro vet puede
  // leerla (el historial es de la clínica) pero no cambiar lo que firmó un colega.
  if (appointment.recordAuthorId !== null) {
    return appointment.recordAuthorId === userId ? { mode: "edit" } : { mode: "read" };
  }

  // Si no existe: la llena el vet ASIGNADO, y solo cuando la cita ya fue atendida (antes no hay
  // consulta que registrar; una cita cancelada o "no se presentó" no tiene examen).
  if (appointment.vetId !== userId) return { mode: "denied", reason: "Solo el veterinario de la cita puede llenar su ficha" };
  if (appointment.status !== "ATTENDED") return { mode: "denied", reason: "Marca la cita como atendida antes de llenar la ficha" };
  return { mode: "create" };
}

// Campos que VE EL DUEÑO. El resto (examen, anamnesis, notas internas, signos vitales) es solo para
// veterinarios. El servicio arma su consulta a partir de esta lista: lo que no está aquí, ni siquiera
// se lee de la BD para el dueño, así que no puede filtrarse por error al navegador.
export const OWNER_VISIBLE_FIELDS = [
  "presumptiveDiagnosis",
  "definitiveDiagnosis",
  "treatment",
  "instructions",
  "nextCheckup",
] as const;

// Una ficha necesita AL MENOS UN diagnóstico: el presuntivo (la hipótesis de la consulta) o el
// definitivo (el confirmado). Ninguno de los dos es obligatorio por separado: en la primera consulta
// muchas veces solo hay presuntivo, y una ficha antigua puede tener solo definitivo.
// Recibe `unknown` porque Zod la llama incluso si otros campos fallaron (ver el esquema).
export function hasSomeDiagnosis(presumptive: unknown, definitive: unknown) {
  const hasText = (value: unknown) => typeof value === "string" && value.trim().length > 0;
  return hasText(presumptive) || hasText(definitive);
}
