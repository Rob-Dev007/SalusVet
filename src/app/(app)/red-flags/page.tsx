import type { Metadata } from "next";
import { Suspense } from "react";
import { formatClinicDateTime } from "@/lib/clinic-time";
import { requireRole } from "@/server/auth/session";
import { BASE_RED_FLAG_LABELS } from "@/domain/triage";
import { listRedFlagsForManagement } from "@/server/red-flags/red-flag.service";
import { FormDisclosure, PageHeader } from "@/components/page-header";
import { badgeClass, chipClass, chipListClass } from "@/lib/ui";
import {
  AddRedFlagForm,
  ApproveDeactivationButton,
  CancelDeactivationButton,
  LockButton,
  RequestDeactivationForm,
} from "./red-flag-forms";

export const metadata: Metadata = { title: "Alertas de triaje · SalusVet" };

export default function RedFlagsPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
      <PageHeader
        eyebrow="Triaje"
        title="Alertas de triaje"
        description="Si el dueño escribe una de estas señales en la pre-consulta, el sistema la marca como emergencia y le pide acudir de inmediato, sin importar el resto de sus respuestas."
      />
      <Suspense fallback={<div aria-hidden className="h-40 animate-pulse rounded-2xl bg-surface" />}>
        <RedFlagsContent />
      </Suspense>
    </main>
  );
}

async function RedFlagsContent() {
  const user = await requireRole("VET", "ADMIN");
  const clinicFlags = await listRedFlagsForManagement();

  return (
    <>
      <div className="rise-in" style={{ animationDelay: "80ms" }}>
        <FormDisclosure title="Añadir una alerta de la clínica" hint="Una palabra o frase y lo que indica" open={clinicFlags.length === 0}>
          <AddRedFlagForm />
        </FormDisclosure>
      </div>

      <section aria-labelledby="clinic-flags" className="flex flex-col gap-3">
        <SectionTitle id="clinic-flags" title="Alertas de la clínica" count={clinicFlags.length} />
        {clinicFlags.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted">Todavía no añadieron alertas propias.</p>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-background shadow-sm">
            {clinicFlags.map((flag) => {
              const pending = flag.active && flag.deactivationRequestedAt !== null;
              const mine = flag.deactivationRequestedById === user.id;
              return (
                <li key={flag.id} className={`flex flex-col gap-3 p-4 sm:p-5 ${flag.active ? "" : "opacity-60"}`}>
                  {/* En móvil, las acciones bajan debajo del texto; desde sm van a la derecha. */}
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="font-medium break-words">
                        “{flag.phrase}” <span className="font-normal text-muted">→ {flag.label}</span>
                        {flag.locked && (
                          <span className={`ml-2 ${badgeClass} bg-accent text-accent-foreground`}>
                            🔒 Protegida
                          </span>
                        )}
                      </p>
                      {/* Auditoría visible: quién la añadió, quién la protegió y quién pidió y aprobó la baja. */}
                      <p className="mt-1 text-xs leading-relaxed text-muted">
                        Añadida por {who(flag.createdBy)} · {formatClinicDateTime(flag.createdAt)}
                        {flag.locked && flag.lockedAt && ` · Protegida por ${who(flag.lockedBy)} · ${formatClinicDateTime(flag.lockedAt)}`}
                      </p>
                      {!flag.active && flag.deactivatedAt && (
                        <p className="text-xs text-muted">
                          {flag.deactivationRequestedAt &&
                            `Baja pedida por ${who(flag.deactivationRequestedBy)} («${flag.deactivationReason}») · `}
                          {flag.deactivationRequestedAt ? "aprobada" : "Desactivada"} por {who(flag.deactivatedBy)} ·{" "}
                          {formatClinicDateTime(flag.deactivatedAt)}
                        </p>
                      )}
                    </div>

                    {/* Qué puede hacer ESTE usuario. Es solo comodidad: cada regla se vuelve a aplicar en el servidor. */}
                    {!flag.active ? (
                      <span className="text-xs text-muted">Inactiva</span>
                    ) : flag.locked ? null : pending ? (
                      <div className="flex flex-wrap items-center gap-2">
                        {!mine && <ApproveDeactivationButton id={flag.id} phrase={flag.phrase} />}
                        <CancelDeactivationButton id={flag.id} mine={mine} />
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-start gap-3">
                        <RequestDeactivationForm id={flag.id} />
                        {user.role === "ADMIN" && <LockButton id={flag.id} phrase={flag.phrase} />}
                      </div>
                    )}
                  </div>

                  {pending && flag.deactivationRequestedAt && (
                    <p className="rounded-xl bg-accent px-4 py-3 text-xs leading-relaxed text-accent-foreground">
                      <span className="font-medium">Baja pendiente</span> · pedida por {who(flag.deactivationRequestedBy)} ·{" "}
                      {formatClinicDateTime(flag.deactivationRequestedAt)}: «{flag.deactivationReason}».{" "}
                      {mine
                        ? "Otra persona del equipo debe aprobarla. Mientras tanto, la alerta sigue activa."
                        : "Sigue activa hasta que la apruebes o la rechaces."}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="base-flags" className="flex flex-col gap-3">
        <SectionTitle id="base-flags" title="Lista base 🔒" count={BASE_RED_FLAG_LABELS.length} />
        <div className="rounded-2xl border border-border bg-background p-4 shadow-sm sm:p-5">
          <p className="text-sm leading-relaxed text-muted">
            Siempre activa. Se cambia solo desde el código, con revisión y pruebas, para que nadie la desactive por error.
          </p>
          <ul className={`mt-4 ${chipListClass}`}>
            {BASE_RED_FLAG_LABELS.map((label) => (
              <li key={label} className={`${chipClass} bg-surface`}>
                {label}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}

// Título de sección con su contador: el mismo de Mis citas y Mis mascotas.
function SectionTitle({ id, title, count }: { id: string; title: string; count: number }) {
  return (
    <div className="flex items-center gap-3">
      <h2 id={id} className="text-base font-semibold">
        {title}
      </h2>
      <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-medium ring-1 ring-border">{count}</span>
      <span aria-hidden className="h-px flex-1 bg-border" />
    </div>
  );
}

// Los usuarios eliminados dejan la referencia en NULL (onDelete: SetNull): la auditoría lo dice.
function who(user: { name: string } | null) {
  return user?.name ?? "usuario eliminado";
}
