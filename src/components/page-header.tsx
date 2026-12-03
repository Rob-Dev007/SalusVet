import type { ReactNode } from "react";

// ENCABEZADO DE PÁGINA de la zona privada: el mismo en todas, así cada pantalla "se siente" parte
// de la misma app (antetítulo de la marca, título en la serif, descripción y, a la derecha, un dato
// o una acción).
export function PageHeader({
  eyebrow,
  title,
  description,
  aside,
}: {
  eyebrow: string;
  title: string;
  description?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <header className="rise-in flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm font-medium text-brand">{eyebrow}</p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-muted">{description}</p>}
      </div>
      {aside}
    </header>
  );
}

// Tarjeta plegable para un formulario ("Registrar una mascota", "Agendar una cita"). <details>
// nativo: se abre y se cierra sin JavaScript y el teclado funciona solo. `open` la deja abierta de
// entrada (por ejemplo, cuando el dueño todavía no tiene mascotas: es lo primero que debe hacer).
export function FormDisclosure({
  title,
  hint,
  open = false,
  children,
}: {
  title: string;
  hint: string;
  open?: boolean;
  children: ReactNode;
}) {
  return (
    <details open={open} className="group rounded-2xl border border-border bg-background shadow-sm open:shadow-md">
      <summary className="flex cursor-pointer list-none items-center gap-4 rounded-2xl px-5 py-4 hover:bg-surface/60 [&::-webkit-details-marker]:hidden">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-xl leading-none text-primary-foreground shadow-sm shadow-primary/30 transition-transform group-open:rotate-45">
          +
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{title}</span>
          <span className="block text-sm text-muted">{hint}</span>
        </span>
        <span aria-hidden className="text-muted transition-transform group-open:rotate-180">
          ⌄
        </span>
      </summary>
      <div className="border-t border-border px-5 py-5">{children}</div>
    </details>
  );
}
