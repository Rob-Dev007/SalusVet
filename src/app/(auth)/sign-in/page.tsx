import type { Metadata } from "next";
import { Suspense } from "react";
import { googleCredentials } from "@/lib/google-auth";
import { AuthForm } from "../auth-form";
import { GoogleButton } from "../google-button";

export const metadata: Metadata = { title: "Iniciar sesión · SalusVet" };

export default function SignInPage() {
  return (
    <>
      <h1 className="mb-4 text-xl font-semibold">Iniciar sesión</h1>
      <div className="flex flex-col gap-4">
        {/* Solo si Google está configurado (lib/google-auth.ts). Suspense: el botón lee ?error= de la URL. */}
        {googleCredentials() && (
          <Suspense>
            <GoogleButton />
          </Suspense>
        )}
        <AuthForm mode="sign-in" />
      </div>
    </>
  );
}
