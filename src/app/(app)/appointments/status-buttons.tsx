"use client";

import { useActionState } from "react";
import type { AppointmentStatus } from "@/generated/prisma/enums";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { toast } from "@/components/toaster";
import { buttonClass } from "@/lib/ui";
import { idleState } from "@/lib/action-state";
import { type ChangeStatusState, changeAppointmentStatusAction } from "./actions";
import { transitionLabels } from "./labels";

const initialState: ChangeStatusState = idleState;

// Cancelar o marcar "no se presentó" no se deshace con un clic: esas transiciones piden
// confirmación. Las que no aparecen aquí (confirmar, atendida) se envían directo.
const confirmations: Partial<
  Record<AppointmentStatus, { title: string; description: string; confirmLabel: string }>
> = {
  CANCELLED: {
    title: "¿Cancelar esta cita?",
    description: "El turno quedará libre para otra persona. Una cita cancelada no se puede reactivar: tendrías que agendar otra.",
    confirmLabel: "Sí, cancelar",
  },
  NO_SHOW: {
    title: "¿Marcar como «no se presentó»?",
    description: "Quedará registrado en el historial de la cita y no se puede deshacer.",
    confirmLabel: "Sí, no se presentó",
  },
};

const variantFor = (to: AppointmentStatus) => (to === "CANCELLED" ? "danger" : to === "NO_SHOW" ? "secondary" : "primary");

// Los botones salen de la MISMA regla que usa el servidor para autorizar (availableTransitionsAt,
// tabla + tiempo). La calcula la página, en el SERVIDOR, y llega como `transitions`: así "ahora" es
// la hora del servidor y no la del navegador (que puede estar mal o diferir al hidratar).
// Ocultarlos es comodidad; si alguien fuerza la petición, el servicio la rechaza igual.
export function StatusButtons({
  appointmentId,
  transitions,
}: {
  appointmentId: string;
  transitions: readonly AppointmentStatus[];
}) {
  // El aviso emergente se lanza DENTRO de la acción (al llegar la respuesta) y no en un useEffect:
  // al confirmar una cita desde "Por confirmar", la cita SALE de esa lista y estos botones se
  // desmontan antes de que un efecto pudiera correr. El store de toasts vive fuera de React, así
  // que el aviso sobrevive aunque este componente ya no exista.
  const [state, formAction, pending] = useActionState(async (prev: ChangeStatusState, formData: FormData) => {
    const result = await changeAppointmentStatusAction(prev, formData);
    if (result.status === "success") toast.success(result.message);
    return result;
  }, initialState);
  if (transitions.length === 0) return null;

  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="appointmentId" value={appointmentId} />
      {transitions.map((to) => {
        const confirmation = confirmations[to];
        const label = pending ? "…" : transitionLabels[to];
        const className = buttonClass(variantFor(to), "sm");

        // Con confirmación: el diálogo vive DENTRO del form, y su botón "Sí, …" es el submit que
        // lleva name="to" y value={to}. El FormData llega a la acción igual que antes.
        if (confirmation) {
          return (
            <ConfirmDialog
              key={to}
              trigger={label}
              triggerClassName={className}
              disabled={pending}
              tone={to === "CANCELLED" ? "danger" : "primary"}
              name="to"
              value={to}
              {...confirmation}
            />
          );
        }

        // Sin confirmación: varios submit en un form; FormData incluye el name/value del pulsado.
        return (
          <button key={to} type="submit" name="to" value={to} disabled={pending} className={className}>
            {label}
          </button>
        );
      })}
      {state.status === "error" && (
        <p aria-live="polite" className="text-xs text-danger">
          {state.message}
        </p>
      )}
    </form>
  );
}
