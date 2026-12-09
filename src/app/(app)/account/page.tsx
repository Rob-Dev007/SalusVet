import type { Metadata } from "next";
import { type ReactNode, Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { requireAccount } from "@/server/auth/session";
import { NameForm } from "./name-form";
import { PasswordForm } from "./password-form";

export const metadata: Metadata = { title: "Mi cuenta · SalusVet" };

// MI CUENTA: dueños y veterinarios cambian su nombre y su contraseña.
// Los cambios los hace Better Auth (/update-user y /change-password), llamado desde el navegador como
// en el inicio de sesión. Lo que protege está en el servidor: la sesión, la contraseña actual, el
// largo mínimo y la regla del nombre (hooks en lib/auth.ts).
export default function AccountPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
      <PageHeader eyebrow="Tu perfil" title="Mi cuenta" description="Actualiza tu nombre y tu contraseña." />
      <Suspense fallback={<div aria-hidden className="h-96 animate-pulse rounded-2xl bg-surface" />}>
        <AccountContent />
      </Suspense>
    </main>
  );
}

async function AccountContent() {
  const account = await requireAccount(); // Cualquier rol: cada uno edita SOLO su propia cuenta

  return (
    <div className="flex flex-col gap-6">
      <Card title="Datos personales" description="Tu nombre aparece en el menú y en tus citas.">
        {/* key: si el nombre cambia, React vuelve a montar el formulario con el valor nuevo. */}
        <NameForm key={account.name} initialName={account.name} />
        <div className="mt-5 border-t border-border pt-4">
          <p className="text-sm font-medium">Correo de acceso</p>
          <p className="mt-0.5 text-sm text-muted break-all">{account.email}</p>
        </div>
      </Card>

      {account.hasPassword ? (
        <Card
          title="Contraseña"
          description="Por seguridad te pedimos la actual. Al cambiarla se cierra la sesión en tus otros dispositivos."
        >
          <PasswordForm />
        </Card>
      ) : (
        // Entró con Google: no hay contraseña que cambiar (Better Auth respondería un error). Su
        // acceso lo protege Google; se lo decimos en vez de mostrar un formulario que fallaría.
        <Card title="Contraseña" description="Entras con tu cuenta de Google, así que no tienes una contraseña de SalusVet.">
          <p className="text-sm text-muted">Para cambiar cómo inicias sesión, gestiona la seguridad desde tu cuenta de Google.</p>
        </Card>
      )}
    </div>
  );
}

function Card({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="rise-in rounded-2xl border border-border bg-background p-5 sm:p-6">
      <h2 className="font-display text-xl">{title}</h2>
      <p className="mt-1 mb-5 text-sm text-muted">{description}</p>
      {children}
    </section>
  );
}
