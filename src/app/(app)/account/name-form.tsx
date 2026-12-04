"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Field, FormAlert, SubmitButton, fieldA11y, inputClass } from "@/components/form";
import { toast } from "@/components/toaster";
import { MAX_NAME, nameError } from "@/domain/credentials";
import { authClient } from "@/lib/auth-client";

// CAMBIAR EL NOMBRE. Se valida aquí (aviso inmediato) y otra vez en el servidor (hook de lib/auth.ts).
export function NameForm({ initialName }: { initialName: string }) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = event.currentTarget.elements.namedItem("name") as HTMLInputElement;
    const name = input.value.trim();
    const found = nameError(name);
    setError(found);
    setServerError(null);
    if (found) return input.focus();
    if (name === initialName) return toast.success("Sin cambios", "Tu nombre ya era ese.");

    setPending(true);
    const { error: apiError } = await authClient.updateUser({ name });
    setPending(false);
    if (apiError) return setServerError(apiError.message ?? "No pudimos guardar tu nombre. Inténtalo de nuevo.");

    toast.success("Nombre actualizado");
    // refresh(): el servidor vuelve a leer la sesión (sale de la BD en cada petición), así que el menú
    // y esta página muestran el nombre nuevo sin recargar todo.
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <FormAlert message={serverError} />
      <Field label="Nombre" htmlFor="name" errors={error ? [error] : undefined}>
        <input
          id="name"
          name="name"
          autoComplete="name"
          defaultValue={initialName}
          maxLength={MAX_NAME}
          onChange={() => error && setError(undefined)}
          className={inputClass(!!error)}
          {...fieldA11y("name", error ? [error] : undefined)}
        />
      </Field>
      <SubmitButton pending={pending} pendingLabel="Guardando…" className="self-start">
        Guardar nombre
      </SubmitButton>
    </form>
  );
}
