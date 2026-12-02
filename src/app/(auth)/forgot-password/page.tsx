import type { Metadata } from "next";
import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata: Metadata = { title: "Recuperar contraseña · SalusVet" };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="mb-4 text-xl font-semibold">¿Olvidaste tu contraseña?</h1>
      <ForgotPasswordForm />
    </>
  );
}
