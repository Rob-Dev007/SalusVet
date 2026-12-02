"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { Field, FormAlert, SubmitButton, fieldA11y, inputClass } from "@/components/form";
import { emailError } from "@/domain/credentials";
import { authClient } from "@/lib/auth-client";

// PASO 1: pedir el enlace de recuperación.
//
// Clave de seguridad: la pantalla final dice LO MISMO exista o no la cuenta ("si hay una cuenta con
// ese correo, te enviamos un enlace"). Si dijéramos "ese correo no está registrado", cualquiera
// podría usar este formulario para averiguar quién es cliente de la clínica.
export function ForgotPasswordForm() {
  const [error, setError] = useState<string | undefined>();
  const [serverError, setServerError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    const invalid = emailError(email);
    setError(invalid);
    setServerError(null);
    if (invalid) {
      event.currentTarget.querySelector<HTMLInputElement>('[name="email"]')?.focus();
      return;
    }

    setPending(true);
    // redirectTo: a dónde lleva el enlace del correo (nuestra página para elegir la contraseña nueva).
    const { error } = await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
    setPending(false);

    // 429 = demasiados pedidos seguidos (Better Auth limita a 3 por minuto). Es el ÚNICO error que
    // mostramos: no revela nada sobre la cuenta y evita que alguien inunde un buzón ajeno.
    if (error?.status === 429) {
      setServerError("Hiciste varios pedidos seguidos. Espera un minuto e inténtalo de nuevo.");
      return;
    }
    if (error) {
      setServerError("No pudimos procesar el pedido. Inténtalo de nuevo en unos minutos.");
      return;
    }
    setSentTo(email);
  }

  if (sentTo) {
    return (
      // role="status": el lector de pantalla anuncia el cambio de pantalla.
      <div role="status" className="flex flex-col gap-4 text-sm">
        <span aria-hidden className="grid size-12 place-items-center rounded-full bg-accent text-brand">
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 6h16v12H4zM4 7l8 6 8-6" />
          </svg>
        </span>
        <p className="text-base font-semibold">Revisa tu correo</p>
        <p className="leading-relaxed text-muted">
          Si hay una cuenta con <strong className="text-foreground">{sentTo}</strong>, te enviamos un enlace para elegir una
          contraseña nueva. Vence en 30 minutos.
        </p>
        <p className="leading-relaxed text-muted">¿No llega? Revisa la carpeta de spam o promociones.</p>
        <button type="button" onClick={() => setSentTo(null)} className="link-underline self-start font-medium text-brand">
          Usar otro correo
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <p className="text-sm leading-relaxed text-muted">Escribe el correo de tu cuenta y te enviaremos un enlace para elegir una contraseña nueva.</p>
      <FormAlert message={serverError} />
      <Field label="Email" htmlFor="email" errors={error ? [error] : undefined}>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="tucorreo@ejemplo.com"
          onChange={() => error && setError(undefined)}
          className={inputClass(!!error)}
          {...fieldA11y("email", error ? [error] : undefined)}
        />
      </Field>
      <SubmitButton pending={pending} pendingLabel="Enviando…" className="mt-2 w-full">
        Enviar enlace
      </SubmitButton>
      <Link href="/sign-in" className="link-underline self-center text-sm text-brand">
        ← Volver a iniciar sesión
      </Link>
    </form>
  );
}
