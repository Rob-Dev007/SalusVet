// PIEZAS COMPARTIDAS DE FORMULARIO. Antes cada formulario tenía su propio <Field> y su propio botón
// con "Guardando…": cinco copias que se veían y se comportaban un poco distinto. Aquí vive UNA
// versión, accesible, que todos usan.
//
// Sin "use client": son componentes "tontos" (solo props → JSX). Funcionan dentro de Client
// Components (los formularios) y también en el servidor si algún día hace falta.
import type { ReactNode } from "react";
import { buttonClass } from "@/lib/ui";

// ---------------------------------------------------------------------------------------------
// INPUT: la clase cambia si el campo tiene error (borde y anillo rojos en vez de azules).
// ---------------------------------------------------------------------------------------------
export function inputClass(invalid = false) {
  return (
    "w-full rounded-lg border bg-surface px-3 py-2 text-sm outline-none transition-colors focus:ring-2 " +
    (invalid
      ? "border-danger focus:border-danger focus:ring-danger/20"
      : "border-border focus:border-primary focus:ring-primary/20")
  );
}

// Atributos de accesibilidad de un campo con error, para ponerlos en el <input> con {...spread}:
//   · aria-invalid: el lector de pantalla dice "inválido" al llegar al campo.
//   · aria-describedby: lee el mensaje de error justo después de la etiqueta. Sin esto, quien no ve
//     la pantalla sabría que algo está mal, pero no QUÉ.
export function fieldA11y(id: string, errors?: string[]) {
  return errors?.length ? { "aria-invalid": true as const, "aria-describedby": `${id}-error` } : {};
}

// ---------------------------------------------------------------------------------------------
// CAMPO: etiqueta + control + pista opcional + errores. El id del error coincide con fieldA11y.
// ---------------------------------------------------------------------------------------------
export function Field({
  label,
  htmlFor,
  errors,
  hint,
  children,
}: {
  label: ReactNode;
  htmlFor: string;
  errors?: string[];
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {/* La pista se oculta mientras hay error: dos textos debajo del campo compiten por atención. */}
      {hint && !errors?.length && <p className="text-xs text-muted">{hint}</p>}
      <FieldError id={`${htmlFor}-error`} errors={errors} />
    </div>
  );
}

// Mensaje de error de un campo, con ícono: el color solo NO basta (daltonismo), el ícono y el texto
// dicen lo mismo sin depender del rojo.
export function FieldError({ id, errors }: { id?: string; errors?: string[] }) {
  if (!errors?.length) return null;
  return (
    <p id={id} className="field-error-in flex items-start gap-1.5 text-xs font-medium text-danger">
      <svg aria-hidden viewBox="0 0 20 20" className="mt-px size-3.5 shrink-0" fill="currentColor">
        <path
          fillRule="evenodd"
          d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm.75-11.5a.75.75 0 0 0-1.5 0v4a.75.75 0 0 0 1.5 0v-4ZM10 14.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
          clipRule="evenodd"
        />
      </svg>
      {/* Varios mensajes del mismo campo se unen en una línea: casi siempre es uno solo. */}
      {errors.join(" · ")}
    </p>
  );
}

// ---------------------------------------------------------------------------------------------
// ALERTA GENERAL del formulario ("Revisa los campos marcados", "Email o contraseña incorrectos").
// role="alert": el lector de pantalla la anuncia EN CUANTO aparece, interrumpiendo. Es lo correcto
// para un error que impide continuar (para avisos tranquilos se usa role="status").
// ---------------------------------------------------------------------------------------------
export function FormAlert({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="field-error-in flex items-start gap-2.5 rounded-lg border border-danger/30 bg-danger/10 px-3.5 py-3 text-sm text-danger"
    >
      <svg aria-hidden viewBox="0 0 20 20" className="mt-0.5 size-4 shrink-0" fill="currentColor">
        <path
          fillRule="evenodd"
          d="M8.5 3.3a1.7 1.7 0 0 1 3 0l6.3 11a1.7 1.7 0 0 1-1.5 2.6H3.7a1.7 1.7 0 0 1-1.5-2.6l6.3-11ZM10 7a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 10 7Zm0 8a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
          clipRule="evenodd"
        />
      </svg>
      <span className="font-medium">{message}</span>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// BOTÓN DE ENVÍO con indicador de carga.
//   · disabled mientras envía: evita el DOBLE ENVÍO (dos clics nerviosos = dos citas iguales).
//   · aria-busy: el lector de pantalla sabe que está trabajando.
//   · El spinner REEMPLAZA visualmente al texto pero el ancho no cambia: el texto queda invisible
//     (no se borra) y el spinner se superpone. Si el botón cambiara de tamaño, todo lo de alrededor
//     "saltaría" en cada clic.
// ---------------------------------------------------------------------------------------------
export function SubmitButton({
  pending,
  pendingLabel,
  children,
  variant = "primary",
  size = "md",
  className = "",
}: {
  pending: boolean;
  pendingLabel: string; // Lo que dice el botón mientras trabaja ("Guardando…")
  children: ReactNode;
  variant?: Parameters<typeof buttonClass>[0];
  size?: Parameters<typeof buttonClass>[1];
  className?: string;
}) {
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending || undefined}
      className={`${buttonClass(variant, size)} relative ${className}`}
    >
      {/* Texto normal: invisible (pero ocupando su lugar) mientras se envía. */}
      <span className={pending ? "invisible" : undefined}>{children}</span>
      {pending && (
        <span className="absolute inset-0 flex items-center justify-center gap-2">
          <Spinner />
          {pendingLabel}
        </span>
      )}
    </button>
  );
}

export function Spinner({ className = "size-4" }: { className?: string }) {
  return (
    // Un círculo tenue + un arco que gira (animate-spin). currentColor: toma el color del texto.
    <svg aria-hidden viewBox="0 0 24 24" className={`animate-spin ${className}`} fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
