"use client"; // Necesita estado (errores, pending) → Client Component

import { useActionState } from "react";
import { DatePicker } from "@/components/date-picker";
import { Field, FormAlert, SubmitButton, fieldA11y, inputClass } from "@/components/form";
import { useActionForm } from "@/components/use-action-form";
import { idleState } from "@/lib/action-state";
import { createPetAction, type CreatePetState } from "./actions";
import { sexLabels, speciesLabels } from "./labels";

const initialState: CreatePetState = idleState;

export function CreatePetForm() {
  // state = lo último que devolvió la action · formAction = lo que va en <form action> · pending = enviando
  const [state, formAction, pending] = useActionState(createPetAction, initialState);
  // Remontar tras cada respuesta, ocultar errores al corregir, foco al primer error y toast al
  // guardar: todo en el hook (components/use-action-form.ts).
  const { formRef, formKey, onChange, markEdited, values, errorsFor, formError } = useActionForm(state, {
    successDescription: "Ya aparece en tu lista y puedes agendarle una cita.",
  });

  // Atajo: las props de cada campo (clase con o sin rojo + atributos de accesibilidad).
  const control = (name: string) => {
    const errors = errorsFor(name);
    return { id: name, name, className: inputClass(!!errors), ...fieldA11y(name, errors) };
  };

  return (
    <form
      key={formKey}
      ref={formRef}
      action={formAction}
      onChange={onChange}
      className="grid gap-4 sm:grid-cols-2"
      noValidate
    >
      <div className="sm:col-span-2">
        <FormAlert message={formError} />
      </div>

      <Field label="Nombre *" htmlFor="name" errors={errorsFor("name")}>
        <input placeholder="Ej. Firulais" defaultValue={values?.name} autoComplete="off" {...control("name")} />
      </Field>

      <Field label="Especie *" htmlFor="species" errors={errorsFor("species")}>
        <select defaultValue={values?.species ?? ""} {...control("species")}>
          <option value="" disabled>
            Selecciona…
          </option>
          {Object.entries(speciesLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Raza" htmlFor="breed" errors={errorsFor("breed")}>
        <input placeholder="Ej. Mestizo, Labrador…" defaultValue={values?.breed} {...control("breed")} />
      </Field>

      <Field label="Sexo" htmlFor="sex" errors={errorsFor("sex")}>
        <select defaultValue={values?.sex ?? "UNKNOWN"} {...control("sex")}>
          {Object.entries(sexLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Fecha de nacimiento" htmlFor="birthDate" errors={errorsFor("birthDate")}>
        {/* Hasta hoy: no se nace en el futuro. Opcional (muchos no saben la fecha exacta). */}
        <DatePicker
          id="birthDate"
          name="birthDate"
          defaultValue={values?.birthDate}
          max="today"
          optional
          invalid={!!errorsFor("birthDate")}
          describedBy={errorsFor("birthDate") ? "birthDate-error" : undefined}
          onValueChange={() => markEdited("birthDate")}
        />
      </Field>

      <Field label="Peso (kg)" htmlFor="weightKg" errors={errorsFor("weightKg")} hint="Puedes usar coma o punto: 12,5">
        <input inputMode="decimal" placeholder="12,5" defaultValue={values?.weightKg} {...control("weightKg")} />
      </Field>

      <div className="sm:col-span-2">
        <Field label="Notas (alergias, antecedentes…)" htmlFor="notes" errors={errorsFor("notes")}>
          <textarea
            rows={3}
            placeholder="Ej. Alérgico al pollo, le dan miedo los ruidos fuertes"
            defaultValue={values?.notes}
            {...control("notes")}
          />
        </Field>
      </div>

      <div className="sm:col-span-2">
        <SubmitButton pending={pending} pendingLabel="Guardando…">
          Registrar mascota
        </SubmitButton>
      </div>
    </form>
  );
}
