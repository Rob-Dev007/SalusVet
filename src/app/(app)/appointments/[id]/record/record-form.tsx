"use client";

import { type ReactNode, useActionState } from "react";
import { DatePicker } from "@/components/date-picker";
import { Field, FormAlert, SubmitButton, fieldA11y, inputClass } from "@/components/form";
import { useActionForm } from "@/components/use-action-form";
import { idleState } from "@/lib/action-state";
import { type SaveRecordState, saveClinicalRecordAction } from "./actions";
import { badgeClass } from "@/lib/ui";

const initialState: SaveRecordState = idleState;

// Valores iniciales como TEXTO (lo que va en defaultValue): la página convierte Decimal y Date.
export type RecordFormValues = Partial<
  Record<
    | "weightKg"
    | "temperatureC"
    | "heartRate"
    | "respiratoryRate"
    | "anamnesis"
    | "physicalExam"
    | "musculoskeletalSystem"
    | "nervousSystem"
    | "internalNotes"
    | "presumptiveDiagnosis"
    | "definitiveDiagnosis"
    | "treatment"
    | "instructions"
    | "nextCheckup",
    string
  >
>;

export function RecordForm({
  appointmentId,
  initial,
  isEdit,
  minCheckup,
}: {
  appointmentId: string;
  initial: RecordFormValues;
  isEdit: boolean;
  minCheckup: string; // "2026-12-03": el calendario no deja elegir hoy ni días pasados
}) {
  const [state, formAction, pending] = useActionState(saveClinicalRecordAction, initialState);
  const { formRef, formKey, onChange, markEdited, values, errorsFor, formError } = useActionForm(state);

  // Si hubo error, se muestra lo que el vet ENVIÓ; si no, lo guardado (o vacío si es nueva).
  const value = (name: keyof RecordFormValues) => values?.[name] ?? initial[name];
  const control = (name: keyof RecordFormValues) => {
    const errors = errorsFor(name);
    return { id: name, name, defaultValue: value(name), className: inputClass(!!errors), ...fieldA11y(name, errors) };
  };

  return (
    <form key={formKey} ref={formRef} action={formAction} onChange={onChange} className="flex flex-col gap-8" noValidate>
      <input type="hidden" name="appointmentId" value={appointmentId} />
      <FormAlert message={formError} />

      <Section title="Signos vitales" audience="vet" description="Opcionales. El peso actualiza la ficha de la mascota.">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Field label="Peso (kg)" htmlFor="weightKg" errors={errorsFor("weightKg")}>
            <input inputMode="decimal" placeholder="12,5" {...control("weightKg")} />
          </Field>
          <Field label="Temperatura (°C)" htmlFor="temperatureC" errors={errorsFor("temperatureC")}>
            <input inputMode="decimal" placeholder="38,5" {...control("temperatureC")} />
          </Field>
          <Field label="F. cardíaca (lpm)" htmlFor="heartRate" errors={errorsFor("heartRate")}>
            <input inputMode="numeric" placeholder="90" {...control("heartRate")} />
          </Field>
          <Field label="F. respiratoria (rpm)" htmlFor="respiratoryRate" errors={errorsFor("respiratoryRate")}>
            <input inputMode="numeric" placeholder="24" {...control("respiratoryRate")} />
          </Field>
        </div>
      </Section>

      <Section title="Consulta" audience="vet">
        <Field label="Anamnesis" htmlFor="anamnesis" errors={errorsFor("anamnesis")} hint="Lo que cuenta el dueño, ampliado en consulta.">
          <textarea rows={3} placeholder="Ej. Vómitos desde hace 2 días, come poco, bebe normal…" {...control("anamnesis")} />
        </Field>
        <Field label="Examen físico" htmlFor="physicalExam" errors={errorsFor("physicalExam")}>
          <textarea rows={3} placeholder="Ej. Mucosas rosadas, abdomen sensible a la palpación…" {...control("physicalExam")} />
        </Field>
        {/* Lado a lado desde sm: son dos sistemas del mismo examen y suelen escribirse cortos. */}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Sistema músculo-esquelético" htmlFor="musculoskeletalSystem" errors={errorsFor("musculoskeletalSystem")}>
            <textarea rows={3} placeholder="Ej. Claudicación grado II en miembro posterior izquierdo…" {...control("musculoskeletalSystem")} />
          </Field>
          <Field label="Sistema nervioso" htmlFor="nervousSystem" errors={errorsFor("nervousSystem")}>
            <textarea rows={3} placeholder="Ej. Alerta, reflejos conservados, sin ataxia…" {...control("nervousSystem")} />
          </Field>
        </div>
      </Section>

      <Section title="Diagnóstico y tratamiento" audience="owner">
        {/* Sub-bloque "Diagnóstico": presuntivo y definitivo juntos, con UNA regla para los dos
            (al menos uno). Por eso el asterisco va en el título del grupo y no en cada campo. */}
        <div className="flex flex-col gap-4 rounded-lg bg-surface p-4 ring-1 ring-border">
          <div>
            <h3 className="text-sm font-semibold">Diagnóstico *</h3>
            <p className="text-xs text-muted">Llena al menos uno. El definitivo puede agregarse después, al editar la ficha.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Presuntivo" htmlFor="presumptiveDiagnosis" errors={errorsFor("presumptiveDiagnosis")}>
              <textarea rows={2} placeholder="Ej. Probable gastroenteritis" {...control("presumptiveDiagnosis")} />
            </Field>
            <Field label="Definitivo" htmlFor="definitiveDiagnosis" errors={errorsFor("definitiveDiagnosis")}>
              <textarea rows={2} placeholder="Ej. Gastroenteritis por cambio de dieta" {...control("definitiveDiagnosis")} />
            </Field>
          </div>
        </div>
        <Field label="Tratamiento" htmlFor="treatment" errors={errorsFor("treatment")} hint="Medicamentos, dosis y duración.">
          <textarea rows={3} placeholder="Ej. Metoclopramida 0,5 mg/kg cada 8 h por 3 días" {...control("treatment")} />
        </Field>
        <Field label="Indicaciones para casa" htmlFor="instructions" errors={errorsFor("instructions")}>
          <textarea rows={3} placeholder="Ej. Dieta blanda por 3 días, agua a libre demanda…" {...control("instructions")} />
        </Field>
        <div className="sm:max-w-xs">
          <Field label="Próximo control" htmlFor="nextCheckup" errors={errorsFor("nextCheckup")}>
            <DatePicker
              id="nextCheckup"
              name="nextCheckup"
              defaultValue={value("nextCheckup")}
              min={minCheckup}
              optional
              invalid={!!errorsFor("nextCheckup")}
              describedBy={errorsFor("nextCheckup") ? "nextCheckup-error" : undefined}
              onValueChange={() => markEdited("nextCheckup")}
            />
          </Field>
        </div>
      </Section>

      <Section title="Notas internas" audience="vet">
        <Field label="Observaciones" htmlFor="internalNotes" errors={errorsFor("internalNotes")}>
          <textarea rows={2} placeholder="Ej. Dueño reacio a hospitalizar; llamar si no mejora" {...control("internalNotes")} />
        </Field>
      </Section>

      <div className="border-t border-border pt-6">
        <SubmitButton pending={pending} pendingLabel="Guardando…" size="lg">
          {isEdit ? "Guardar cambios" : "Guardar ficha"}
        </SubmitButton>
      </div>
    </form>
  );
}

// Bloque del formulario con una ETIQUETA de quién lo verá. El vet decide qué escribe en cada
// sitio sabiendo si lo leerá el dueño: no se le escapa una nota interna en el diagnóstico.
function Section({
  title,
  audience,
  description,
  children,
}: {
  title: string;
  audience: "owner" | "vet";
  description?: string;
  children: ReactNode;
}) {
  return (
    <fieldset className="flex flex-col gap-4 rounded-xl border border-border p-5">
      <legend className="flex items-center gap-2 px-2">
        <span className="font-display text-xl">{title}</span>
        <span
          className={`${badgeClass} ${
            audience === "owner" ? "bg-accent text-accent-foreground" : "bg-surface text-muted ring-1 ring-border"
          }`}
        >
          {audience === "owner" ? "Visible para el dueño" : "Solo veterinarios"}
        </span>
      </legend>
      {description && <p className="-mt-1 text-sm text-muted">{description}</p>}
      {children}
    </fieldset>
  );
}
