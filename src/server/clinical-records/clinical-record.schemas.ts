import "server-only";
import { z } from "zod";
import { hasSomeDiagnosis } from "@/domain/clinical-record";
import { blankToUndefined, optionalDecimal, optionalInt, optionalText } from "../shared/form-fields";

// ESQUEMA DE LA FICHA CLÍNICA. Los rangos de signos vitales son AMPLIOS (perros, gatos y vacas):
// atrapan errores de tipeo ("385" en vez de "38.5"), no reemplazan el criterio del veterinario.
// Son los MISMOS que los CHECK de la migración: si Zod dejara pasar algo que la BD rechaza, el
// usuario vería un error técnico en vez de un mensaje claro.
//
// Fuera, deliberadamente: authorId (sale de la SESIÓN) y el paciente (sale de la CITA). Un
// formulario falsificado no puede firmar como otro vet ni colgar la ficha en otra mascota.
export const ClinicalRecordSchema = z
  .object({
    appointmentId: z.string({ error: "Cita no válida" }).min(1, { error: "Cita no válida" }),

    weightKg: optionalDecimal({ max: 2000, unit: "kg", positive: true }),
    temperatureC: optionalDecimal({ min: 30, max: 45, unit: "°C" }),
    heartRate: optionalInt({ min: 10, max: 400, unit: "lpm" }),
    respiratoryRate: optionalInt({ min: 2, max: 200, unit: "rpm" }),

    anamnesis: optionalText(5000),
    physicalExam: optionalText(5000),
    musculoskeletalSystem: optionalText(5000),
    nervousSystem: optionalText(5000),
    internalNotes: optionalText(5000),

    // Los dos opcionales por separado; la regla "al menos uno" va abajo, en el .refine del objeto.
    presumptiveDiagnosis: optionalText(2000),
    definitiveDiagnosis: optionalText(2000),
    treatment: optionalText(5000),
    instructions: optionalText(5000),

    // Próximo control: solo fecha ("2026-12-15"). Si se llena, no puede ser hoy ni antes: un control
    // "pasado" no le sirve al dueño. Se compara como texto AAAA-MM-DD con el día de la CLÍNICA
    // (inyectado por el servicio), así no depende de la zona horaria del servidor.
    nextCheckup: z.preprocess(
      blankToUndefined,
      z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, { error: "Fecha inválida" })
        .optional(),
    ),
  })
  .refine((data) => hasSomeDiagnosis(data.presumptiveDiagnosis, data.definitiveDiagnosis), {
    error: "Escribe al menos un diagnóstico: presuntivo o definitivo",
    path: ["presumptiveDiagnosis"], // El error se pinta bajo el primer campo de diagnóstico
    // Sin `when`, Zod SALTA esta regla si otro campo falló (ej. la temperatura): el vet corregiría la
    // temperatura y recién en el segundo envío se enteraría de que falta el diagnóstico. Con `when`
    // se evalúa aunque otros campos fallen, y por eso hasSomeDiagnosis acepta `unknown` (los datos
    // pueden venir sin validar). Solo exigimos que sea un objeto, para poder leer sus campos.
    when: (payload) => typeof payload.value === "object" && payload.value !== null,
  });

export type ClinicalRecordInput = z.infer<typeof ClinicalRecordSchema>;

// Regla que necesita "hoy": se valida aparte, con el día de la clínica como parámetro.
export function nextCheckupError(nextCheckup: string | undefined, todayKey: string) {
  return nextCheckup !== undefined && nextCheckup <= todayKey ? "El próximo control debe ser después de hoy" : null;
}
