"use client";

// HOOK PARA FORMULARIOS CON SERVER ACTION. Reúne lo que antes cada formulario repetía a mano, y
// agrega tres mejoras de experiencia:
//   1. Remontar el <form> con cada respuesta (key nueva), para que los campos —incluidos los
//      <select>— arranquen desde lo que el usuario envió (ver el comentario en create-pet-form).
//   2. El error de un campo DESAPARECE en cuanto el usuario lo edita: si ya lo está corrigiendo,
//      seguir gritándole "obligatorio" en rojo solo estorba. Vuelve a validarse al reenviar.
//   3. Tras un error, el foco salta al PRIMER campo inválido: el usuario (y el lector de pantalla)
//      llega directo a lo que tiene que arreglar, sin buscarlo.
//   4. Si todo salió bien, muestra un aviso emergente (toast).
import { type FormEvent, useEffect, useRef, useState } from "react";
import type { ActionState } from "@/lib/action-state";
import { toast } from "./toaster";

export function useActionForm<TData>(
  state: ActionState<TData>,
  { successDescription }: { successDescription?: string } = {},
) {
  const formRef = useRef<HTMLFormElement>(null);
  const [lastState, setLastState] = useState(state);
  const [formKey, setFormKey] = useState(0);
  // Campos que el usuario tocó DESPUÉS de la última respuesta del servidor.
  const [edited, setEdited] = useState<ReadonlySet<string>>(() => new Set());

  // "Ajustar estado durante el render" cuando llega una respuesta nueva (sin useEffect: evita un
  // render extra con datos viejos). Es el patrón que ya usaban los formularios.
  if (state !== lastState) {
    setLastState(state);
    setFormKey(formKey + 1);
    setEdited(new Set());
  }

  // La ÚLTIMA respuesta que ya se anunció (con toast o con foco). Ver el efecto de abajo.
  const announced = useRef<ActionState<TData> | null>(null);

  // useEffect SÍ hace falta aquí: mostrar un toast y mover el foco son efectos HACIA AFUERA de este
  // componente (otro componente y el DOM). Hacerlos durante el render rompería las reglas de React.
  //
  // ⚠️ Next 16 con Cache Components NO desmonta la página al navegar: la OCULTA con <Activity> y
  // conserva su estado (también el resultado de useActionState). Al volver, los efectos se ejecutan
  // OTRA VEZ con el mismo `state` "success" → el aviso salía de nuevo cada vez que regresabas.
  // Por eso anunciamos cada respuesta UNA sola vez: el ref también sobrevive al ocultamiento, así
  // que al volver ve que esta respuesta ya se mostró y no hace nada.
  // (Comparamos por REFERENCIA: cada envío devuelve un objeto nuevo, aunque diga lo mismo.)
  useEffect(() => {
    if (announced.current === state) return;
    announced.current = state;

    if (state.status === "success") {
      toast.success(state.message, successDescription);
    } else if (state.status === "error") {
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    }
  }, [state, successDescription]);

  // Se conecta al <form onChange>: los eventos de los campos "burbujean" hasta el formulario, así
  // UN solo manejador sirve para todos (no hace falta un onChange en cada input).
  function onChange(event: FormEvent<HTMLFormElement>) {
    markEdited((event.target as HTMLInputElement).name);
  }

  // Para controles propios que NO emiten eventos nativos (el selector de fecha guarda su valor en
  // un <input type="hidden">, y React no dispara onChange por cambios en campos ocultos).
  function markEdited(name: string) {
    if (name && !edited.has(name)) setEdited(new Set(edited).add(name));
  }

  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;

  return {
    formRef,
    formKey,
    onChange,
    markEdited,
    // Lo que el usuario envió, para devolverlo a los campos si hubo error.
    values: state.status === "error" ? state.values : undefined,
    // errorsFor("scheduledAt", ["date", "time"]): el error de un dato que se arma con VARIOS inputs
    // se oculta si el usuario editó cualquiera de ellos.
    errorsFor(key: string, inputs: string[] = [key]) {
      if (inputs.some((input) => edited.has(input))) return undefined;
      return fieldErrors?.[key];
    },
    // Mensaje general ("Revisa los campos marcados"): se oculta en cuanto el usuario empieza a
    // corregir, porque ya sabe qué pasó (y quizás ya no queda ningún campo marcado).
    formError: state.status === "error" && edited.size === 0 ? state.message : null,
  };
}
