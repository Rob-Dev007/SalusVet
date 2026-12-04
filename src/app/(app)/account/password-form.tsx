"use client";

import { type FormEvent, useState } from "react";
import { Field, FormAlert, SubmitButton, fieldA11y, inputClass } from "@/components/form";
import { PasswordInput } from "@/components/password-input";
import { toast } from "@/components/toaster";
import { MIN_PASSWORD, newPasswordErrors } from "@/domain/credentials";
import { authClient } from "@/lib/auth-client";

type FieldName = "currentPassword" | "password" | "confirmPassword";
type Errors = Partial<Record<FieldName, string>>;

// CAMBIAR LA CONTRASEÑA estando dentro de la cuenta. A diferencia de "olvidé mi contraseña" (que
// prueba quién eres con un enlace al correo), aquí lo prueba la contraseña ACTUAL: así, alguien que
// encuentre tu sesión abierta en otro equipo no puede cambiarla y dejarte fuera.
export function PasswordForm() {
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const currentPassword = String(data.get("currentPassword") ?? "");
    const password = String(data.get("password") ?? "");

    const found: Errors = {
      ...(currentPassword ? {} : { currentPassword: "Escribe tu contraseña actual" }),
      ...newPasswordErrors(password, String(data.get("confirmPassword") ?? "")),
    };
    if (!found.password && currentPassword && password === currentPassword) found.password = "Debe ser distinta de la actual";
    setErrors(found);
    setServerError(null);
    const first = (["currentPassword", "password", "confirmPassword"] as const).find((name) => found[name]);
    if (first) return form.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();

    setPending(true);
    const { error } = await authClient.changePassword({
      currentPassword,
      newPassword: password,
      // Cierra las sesiones de los OTROS dispositivos (esta sigue abierta). Si alguien más tenía tu
      // sesión, queda fuera en ese momento.
      revokeOtherSessions: true,
    });
    setPending(false);

    if (error) {
      // INVALID_PASSWORD: la actual no coincide. Es un error del campo, no un fallo general.
      if (error.code === "INVALID_PASSWORD") {
        setErrors({ currentPassword: "La contraseña actual no es correcta" });
        form.querySelector<HTMLInputElement>('[name="currentPassword"]')?.focus();
      } else if (error.status === 429) {
        setServerError("Demasiados intentos. Espera un minuto y vuelve a probar.");
      } else {
        setServerError("No pudimos cambiar la contraseña. Inténtalo de nuevo.");
      }
      return;
    }

    form.reset(); // Las contraseñas no deben quedarse escritas en pantalla
    toast.success("Contraseña actualizada", "Se cerró la sesión en tus otros dispositivos.");
  }

  const control = (name: FieldName) => ({
    id: name,
    name,
    className: inputClass(!!errors[name]),
    onChange: () => errors[name] && setErrors({ ...errors, [name]: undefined }),
    ...fieldA11y(name, errors[name] ? [errors[name]] : undefined),
  });

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <FormAlert message={serverError} />
      <Field label="Contraseña actual" htmlFor="currentPassword" errors={errors.currentPassword ? [errors.currentPassword] : undefined}>
        <PasswordInput autoComplete="current-password" {...control("currentPassword")} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Contraseña nueva" htmlFor="password" errors={errors.password ? [errors.password] : undefined} hint={`Mínimo ${MIN_PASSWORD} caracteres`}>
          <PasswordInput autoComplete="new-password" placeholder={`Mínimo ${MIN_PASSWORD} caracteres`} {...control("password")} />
        </Field>
        <Field label="Confirmar contraseña" htmlFor="confirmPassword" errors={errors.confirmPassword ? [errors.confirmPassword] : undefined}>
          <PasswordInput autoComplete="new-password" placeholder="Repite la contraseña" {...control("confirmPassword")} />
        </Field>
      </div>
      <SubmitButton pending={pending} pendingLabel="Cambiando…" className="self-start">
        Cambiar contraseña
      </SubmitButton>
    </form>
  );
}
