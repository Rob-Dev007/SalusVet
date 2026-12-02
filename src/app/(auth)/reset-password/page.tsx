import type { Metadata } from "next";
import { Suspense } from "react";
import { InvalidLink, ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = { title: "Nueva contraseña · SalusVet" };

// A esta página llega el enlace del correo, pasando antes por Better Auth:
//   /api/auth/reset-password/<token>?callbackURL=/reset-password
//     → token válido:   /reset-password?token=<token>
//     → token inválido: /reset-password?error=INVALID_TOKEN
// searchParams se lee DENTRO de Suspense: el marco de la página sigue siendo estático.
export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <>
      <h1 className="mb-4 text-xl font-semibold">Elige una contraseña nueva</h1>
      <Suspense fallback={<p className="text-sm text-muted">Cargando…</p>}>
        <ResetContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ResetContent({ searchParams }: { searchParams: PageProps<"/reset-password">["searchParams"] }) {
  const { token, error } = await searchParams;
  // Sin token (o con error): no hay nada que restablecer. Lo validamos de verdad al enviar: aquí
  // solo evitamos mostrar un formulario que seguro va a fallar.
  if (error || typeof token !== "string" || !token) return <InvalidLink />;
  return <ResetPasswordForm token={token} />;
}
