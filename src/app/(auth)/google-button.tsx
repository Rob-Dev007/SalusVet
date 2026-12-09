"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { FormAlert } from "@/components/form";
import { authClient } from "@/lib/auth-client";

// Si Google rechaza o falla, Better Auth vuelve a esta página con ?error=<código>. Traducimos los
// códigos que tienen sentido para la persona; el resto cae en un mensaje genérico.
const googleErrors: Record<string, string> = {
  // Ya existe una cuenta con contraseña y ese email (ver lib/auth.ts: no se unen solas, a propósito).
  account_not_linked: "Ya tienes una cuenta con ese correo. Entra con tu email y contraseña.",
  access_denied: "Cancelaste el inicio con Google.", // La persona cerró la ventana de Google o no dio permiso
};

// BOTÓN "CONTINUAR CON GOOGLE" (sirve igual para entrar y para registrarse: si el correo es nuevo,
// Better Auth crea la cuenta). La navegación es COMPLETA: el navegador va a Google y vuelve a
// /continuar, que manda a cada rol a su inicio. Así no hay caché del router que limpiar.
export function GoogleButton() {
  const error = useSearchParams().get("error");
  const [pending, setPending] = useState(false);

  async function handleClick() {
    setPending(true);
    const { error: apiError } = await authClient.signIn.social({
      provider: "google",
      callbackURL: "/continuar", //       Tras entrar: el inicio de su rol
      errorCallbackURL: "/sign-in", //    Si algo falla: aquí, con ?error=...
    });
    // Si todo va bien, el navegador ya se está yendo a Google. Solo volvemos aquí si no pudo empezar.
    if (apiError) setPending(false);
  }

  return (
    <div className="flex flex-col gap-4">
      <FormAlert message={error ? (googleErrors[error] ?? "No pudimos entrar con Google. Inténtalo de nuevo.") : null} />
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        className="flex w-full items-center justify-center gap-3 rounded-lg border border-border bg-background px-4 py-2.5 text-sm font-medium transition-colors hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none disabled:opacity-60"
      >
        <GoogleLogo />
        {pending ? "Abriendo Google…" : "Continuar con Google"}
      </button>
      {/* Separador "o": el formulario de email y contraseña sigue debajo. */}
      <div className="flex items-center gap-3 text-xs text-muted" aria-hidden>
        <span className="h-px flex-1 bg-border" />o<span className="h-px flex-1 bg-border" />
      </div>
    </div>
  );
}

// Logo de Google en sus colores (las pautas de Google piden usarlo así en este tipo de botón).
function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className="size-5 shrink-0">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
      />
    </svg>
  );
}
