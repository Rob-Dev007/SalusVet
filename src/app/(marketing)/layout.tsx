// LAYOUT DEL SITIO PÚBLICO (route group "marketing": los paréntesis no aparecen en la URL, así que
// esta portada sigue siendo "/").
//
// Decisión clave: este layout NO consulta la sesión. Si llamara a getOptionalUser(), cada visita
// tendría que ir a la BD y la página dejaría de ser HTML estático. Así, la portada se genera UNA
// vez al compilar y Vercel la sirve desde su CDN: carga instantánea y cero consultas por visitante.
// El botón "Agendar cita" lleva a /appointments; si no hay sesión, el proxy manda al login.
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { Wordmark } from "@/components/wordmark";
import { buttonClass } from "@/lib/ui";
import { clinic, sections, whatsappUrl } from "./content";

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      {/* sticky + fondo semitransparente con desenfoque: el menú acompaña al hacer scroll sin
          tapar del todo el contenido de atrás. */}
      <header className="sticky top-0 z-20 border-b border-border/70 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Wordmark className="text-2xl" />

          {/* En móvil se oculta: las secciones se alcanzan haciendo scroll, y el espacio se
              reserva para lo importante (agendar). */}
          <nav aria-label="Secciones" className="hidden md:block">
            <ul className="flex items-center gap-6">
              {sections.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.id}`} className="link-underline text-sm text-muted hover:text-foreground">
                    {section.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link href="/sign-in" className="link-underline hidden text-sm text-muted hover:text-foreground sm:inline">
              Iniciar sesión
            </Link>
            <Link href="/appointments" className={buttonClass("primary", "sm")}>
              Agendar cita
            </Link>
          </div>
        </div>
      </header>

      <main className="flex flex-1 flex-col">{children}</main>

      <footer className="border-t border-border bg-surface">
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 text-sm sm:grid-cols-3">
          <div className="flex flex-col gap-3">
            <Wordmark className="text-2xl" />
            <p className="text-muted">{clinic.tagline}.</p>
            {/* Redes: enlaces que solo tienen un ÍCONO. aria-label les da nombre: sin él, el lector
                de pantalla diría "enlace" sin decir a dónde lleva. */}
            <div className="flex items-center gap-2">
              <SocialLink href={clinic.facebook.url} label={`SalusVet en Facebook (${clinic.facebook.handle})`}>
                <path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.9v3h2.6V21h3Z" />
              </SocialLink>
              <SocialLink href={whatsappUrl} label="Escribir a SalusVet por WhatsApp">
                <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2c0 1.3.9 2.5 1 2.7.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z" />
              </SocialLink>
            </div>
          </div>
          <div className="flex flex-col gap-1 text-muted">
            <p className="font-medium text-foreground">Dónde estamos</p>
            <p>{clinic.address}</p>
            <p>{clinic.city}</p>
            {/* Igual que en Contacto: el número abre WhatsApp. */}
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="link-underline mt-1 self-start hover:text-foreground"
            >
              {clinic.phone}
            </a>
          </div>
          <div className="flex flex-col gap-1 text-muted">
            <p className="font-medium text-foreground">Para clientes</p>
            <Link href="/sign-up" className="link-underline self-start hover:text-foreground">
              Crear una cuenta
            </Link>
            <Link href="/sign-in" className="link-underline self-start hover:text-foreground">
              Iniciar sesión
            </Link>
          </div>
        </div>
        <p className="border-t border-border px-4 py-4 text-center text-xs text-muted">
          {/* Sin new Date().getFullYear(): con cacheComponents, leer la hora durante el prerender es
              un error (la página estática quedaría "congelada" con el año de la compilación). */}
          © {clinic.name} · {clinic.city}
        </p>
      </footer>
    </>
  );
}

// Botón redondo con el ícono de una red social. Enlace EXTERNO: pestaña nueva + noopener noreferrer.
function SocialLink({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label} // Tooltip al pasar el mouse: también ayuda a quien ve el ícono y duda qué es
      className="grid size-9 place-items-center rounded-full border border-border text-muted hover:-translate-y-px hover:border-primary hover:text-brand"
    >
      <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="currentColor">
        {children}
      </svg>
    </a>
  );
}
