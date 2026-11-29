"use client";

// DIÁLOGO DE CONFIRMACIÓN con la estética de SalusVet. Reemplaza a window.confirm(), que muestra
// una ventana del sistema operativo: no se puede estilizar y se ve distinta en cada navegador.
//
// Se apoya en el elemento <dialog> de HTML. Con showModal() el NAVEGADOR nos da lo más difícil:
//   · Escape cierra el diálogo.
//   · El foco queda atrapado dentro (Tab no se escapa a la página de atrás).
//   · La página de atrás no se puede pulsar mientras está abierto.
//   · ::backdrop es el fondo que lo rodea, y se estiliza con CSS.
// Sin librerías: menos código que mantener y accesible por defecto.
//
// CÓMO SE USA: va DENTRO de un <form>. El botón de confirmar es un submit normal, así que envía
// el formulario como antes (con su name/value). La Server Action no se entera de que hay diálogo.
import { type ReactNode, useId, useRef } from "react";
import { buttonClass } from "@/lib/ui";

type Tone = "primary" | "danger";

export function ConfirmDialog({
  trigger,
  triggerClassName,
  title,
  description,
  confirmLabel,
  tone = "primary",
  name,
  value,
  disabled = false,
}: {
  trigger: ReactNode; //          Contenido del botón que ABRE el diálogo ("Cancelar cita")
  triggerClassName: string;
  title: string;
  description: string;
  confirmLabel: string; //        "Sí, cancelar"
  tone?: Tone; //                 danger = acción destructiva (botón rojo e ícono de aviso)
  name?: string; //               name/value del botón de confirmar: viajan en el FormData
  value?: string;
  disabled?: boolean;
}) {
  // useRef: una referencia al elemento REAL del DOM. React pinta el <dialog>, pero abrirlo en modo
  // modal solo se puede con su método showModal(), y para llamarlo necesitamos el elemento.
  const dialogRef = useRef<HTMLDialogElement>(null);

  // IDs únicos para conectar el diálogo con su título y su texto: el lector de pantalla anuncia
  // "¿Cancelar esta cita?, diálogo" y luego lee la descripción. useId evita choques si hay
  // varios diálogos en la misma página (uno por cita).
  const titleId = useId();
  const descriptionId = useId();

  const open = () => dialogRef.current?.showModal(); // ?. → si aún no existe (null), no hace nada
  const close = () => dialogRef.current?.close();

  return (
    <>
      {/* type="button" es OBLIGATORIO: dentro de un <form>, un botón sin type es submit y
          enviaría el formulario en vez de abrir el diálogo. */}
      <button type="button" onClick={open} disabled={disabled} className={triggerClassName}>
        {trigger}
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        // Clic en el fondo oscuro = cerrar. El contenido va en un <div> interior: si el clic cae
        // en el propio <dialog> (y no en el div), es que fue FUERA de la tarjeta.
        onClick={(event) => event.target === event.currentTarget && close()}
        className="confirm-dialog m-auto w-[min(26rem,calc(100%-2rem))] rounded-2xl border border-border bg-background p-0 text-foreground shadow-2xl"
      >
        <div className="flex gap-4 p-6">
          <span
            aria-hidden
            className={`grid size-10 shrink-0 place-items-center rounded-full ${
              tone === "danger" ? "bg-danger/10 text-danger" : "bg-accent text-accent-foreground"
            }`}
          >
            <ToneIcon tone={tone} />
          </span>

          <div className="flex min-w-0 flex-col gap-2">
            <h2 id={titleId} className="font-display text-xl leading-tight text-brand">
              {title}
            </h2>
            <p id={descriptionId} className="text-sm leading-relaxed text-muted">
              {description}
            </p>

            <div className="mt-4 flex flex-wrap justify-end gap-2">
              {/* Otra vez type="button": "Volver" NUNCA debe enviar el formulario. */}
              <button type="button" onClick={close} autoFocus className={buttonClass("secondary", "sm")}>
                Volver
              </button>
              {/* El ÚNICO submit. Cerramos el diálogo y el navegador sigue con el envío normal. */}
              <button
                type="submit"
                name={name}
                value={value}
                onClick={close}
                // En la página, "danger" es un botón con borde (para no gritar en cada tarjeta). Aquí
                // es LA decisión del diálogo: relleno sólido para que no haya duda de qué hace.
                className={buttonClass(tone === "danger" ? "dangerSolid" : "primary", "sm")}
              >
                {confirmLabel}
              </button>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}

// Ícono según el tono: triángulo de aviso para lo destructivo, escudo para lo demás.
function ToneIcon({ tone }: { tone: Tone }) {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      {tone === "danger" ? (
        <path d="M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
      ) : (
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
      )}
    </svg>
  );
}
