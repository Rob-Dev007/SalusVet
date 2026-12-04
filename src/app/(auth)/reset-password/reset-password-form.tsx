"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Field, FormAlert, SubmitButton, fieldA11y, inputClass } from "@/components/form";
import { PasswordInput } from "@/components/password-input";
import { toast } from "@/components/toaster";
import { MIN_PASSWORD, newPasswordErrors } from "@/domain/credentials";
import { authClient } from "@/lib/auth-client";

type Errors = { password?: string; confirmPassword?: string };

// PASO 2: elegir la contraseña nueva con el token que llegó por correo.
// El token viaja en la URL (?token=...) y se le pasa a Better Auth, que lo valida (existe, no venció,
// no se usó) y lo CONSUME: el mismo enlace no sirve dos veces.
export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const password = String(data.get("password") ?? "");
    const found = newPasswordErrors(password, String(data.get("confirmPassword") ?? ""));
    setErrors(found);
    setServerError(null);
    const first = Object.keys(found)[0];
    if (first) {
      form.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
      return;
    }

    setPending(true);
    const { error } = await authClient.resetPassword({ newPassword: password, token });

    if (error) {
      setPending(false);
      // INVALID_TOKEN: venció, ya se usó o fue alterado. No hay nada que corregir en el formulario:
      // hay que pedir otro enlace.
      if (error.code === "INVALID_TOKEN") setExpired(true);
      else setServerError("No pudimos cambiar la contraseña. Inténtalo de nuevo.");
      return;
    }

    // Éxito. Better Auth cerró TODAS las sesiones (revokeSessionsOnPasswordReset): toca entrar de
    // nuevo con la contraseña nueva. pending sigue en true hasta que cargue el login (sin doble envío).
    toast.success("Contraseña actualizada", "Inicia sesión con tu nueva contraseña.");
    router.push("/sign-in");
  }

  if (expired) return <InvalidLink />;

  const control = (name: keyof Errors) => ({
    id: name,
    name,
    autoComplete: "new-password",
    className: inputClass(!!errors[name]),
    onChange: () => errors[name] && setErrors({ ...errors, [name]: undefined }),
    ...fieldA11y(name, errors[name] ? [errors[name]] : undefined),
  });

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <FormAlert message={serverError} />
      <Field label="Contraseña nueva" htmlFor="password" errors={errors.password ? [errors.password] : undefined} hint={`Mínimo ${MIN_PASSWORD} caracteres`}>
        <PasswordInput placeholder={`Mínimo ${MIN_PASSWORD} caracteres`} {...control("password")} />
      </Field>
      <Field label="Confirmar contraseña" htmlFor="confirmPassword" errors={errors.confirmPassword ? [errors.confirmPassword] : undefined}>
        <PasswordInput placeholder="Repite la contraseña" {...control("confirmPassword")} />
      </Field>
      <SubmitButton pending={pending} pendingLabel="Guardando…" className="mt-2 w-full">
        Guardar contraseña
      </SubmitButton>
    </form>
  );
}

// Enlace vencido, ya usado o inválido. También lo muestra la página si Better Auth redirige con
// ?error=INVALID_TOKEN (el token ni siquiera llegó a ser válido).
export function InvalidLink() {
  return (
    <div role="alert" className="flex flex-col gap-4 text-sm">
      <p className="text-base font-semibold">Este enlace ya no sirve</p>
      <p className="leading-relaxed text-muted">
        Los enlaces para restablecer la contraseña vencen a los 30 minutos y solo se pueden usar una vez. Pide uno nuevo.
      </p>
      <Link href="/forgot-password" className="link-underline self-start font-medium text-brand">
        Pedir un enlace nuevo →
      </Link>
    </div>
  );
}
