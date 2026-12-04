"use client";

import { useActionState } from "react";
import { DatePicker } from "@/components/date-picker";
import { Field, FieldError, FormAlert, SubmitButton, fieldA11y, inputClass } from "@/components/form";
import { useActionForm } from "@/components/use-action-form";
import { CLINIC_SLOTS } from "@/lib/clinic-time";
import { idleState } from "@/lib/action-state";
import { type BookAppointmentState, bookAppointmentAction } from "./actions";

const initialState: BookAppointmentState = idleState;

type Option = { id: string; name: string };

export function BookAppointmentForm({ pets, vets }: { pets: Option[]; vets: Option[] }) {
  const [state, formAction, pending] = useActionState(bookAppointmentAction, initialState);
  const { formRef, formKey, onChange, markEdited, values, errorsFor, formError } = useActionForm(state, {
    successDescription: "Te avisaremos cuando el veterinario la confirme. Mientras tanto, puedes completar la pre-consulta.",
  });

  const control = (name: string, errors = errorsFor(name)) => ({
    id: name,
    name,
    className: inputClass(!!errors),
    ...fieldA11y(name, errors),
  });

  // Fecha y turno son DOS inputs, pero el servidor los valida como UN dato (scheduledAt). El error
  // se oculta si el usuario toca cualquiera de los dos, y ambos se marcan en rojo.
  const scheduleErrors = errorsFor("scheduledAt", ["date", "time"]);
  const scheduleA11y = scheduleErrors ? { "aria-invalid": true as const, "aria-describedby": "scheduledAt-error" } : {};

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

      <Field label="Mascota *" htmlFor="petId" errors={errorsFor("petId")}>
        <select defaultValue={values?.petId ?? ""} {...control("petId")}>
          <option value="" disabled>
            Selecciona…
          </option>
          {pets.map((pet) => (
            <option key={pet.id} value={pet.id}>
              {pet.name}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Veterinario *" htmlFor="vetId" errors={errorsFor("vetId")}>
        <select defaultValue={values?.vetId ?? ""} {...control("vetId")}>
          <option value="" disabled>
            Selecciona…
          </option>
          {vets.map((vet) => (
            <option key={vet.id} value={vet.id}>
              {vet.name}
            </option>
          ))}
        </select>
      </Field>

      {/* Fecha y turno por separado. Antes era un <input type="datetime-local" step={1800}>, pero
          `step` es solo una SUGERENCIA: el navegador deja escribir 16:10 y el error llegaba recién al
          enviar. Con una lista de turnos, la hora inválida directamente no se puede elegir.
          (El servidor sigue validando igual: un formulario se puede falsificar.) */}
      {/* Ocupa la fila completa y usa las MISMAS dos columnas que el form: la fecha queda bajo
          "Mascota" y el turno bajo "Veterinario", alineados. */}
      <fieldset className="flex flex-col gap-1.5 sm:col-span-2">
        <legend className="mb-1.5 text-sm font-medium">Fecha y turno (hora de la clínica) *</legend>
        <div className="grid grid-cols-2 gap-4">
          <label htmlFor="date" className="sr-only">
            Fecha
          </label>
          {/* Desde hoy: una cita en el pasado no existe (el servidor también lo valida). */}
          <DatePicker
            id="date"
            name="date"
            defaultValue={values?.date}
            min="today"
            placeholder="Fecha"
            invalid={!!scheduleErrors}
            describedBy={scheduleErrors ? "scheduledAt-error" : undefined}
            onValueChange={() => markEdited("date")}
          />
          <label htmlFor="time" className="sr-only">
            Turno
          </label>
          <select defaultValue={values?.time ?? ""} {...control("time", scheduleErrors)} {...scheduleA11y}>
            <option value="" disabled>
              Turno…
            </option>
            {CLINIC_SLOTS.map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </select>
        </div>
        <FieldError id="scheduledAt-error" errors={scheduleErrors} />
      </fieldset>

      <div className="sm:col-span-2">
        <Field label="Motivo de la consulta *" htmlFor="reason" errors={errorsFor("reason")}>
          <textarea
            rows={3}
            placeholder="Ej. Vómitos desde ayer, no quiere comer"
            defaultValue={values?.reason}
            {...control("reason")}
          />
        </Field>
      </div>

      <div className="sm:col-span-2">
        <SubmitButton pending={pending} pendingLabel="Agendando…">
          Solicitar cita
        </SubmitButton>
      </div>
    </form>
  );
}
