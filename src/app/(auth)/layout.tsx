import Image from "next/image";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { Wordmark } from "@/components/wordmark";

// Layout compartido por /sign-in y /sign-up. Los paréntesis de (auth) agrupan rutas
// sin aparecer en la URL: la ruta es /sign-in, no /auth/sign-in.
//
// PANTALLA DIVIDIDA (patrón "split screen" de los logins de marca):
//   · Izquierda: panel de marca en marino FIJO con el logo. Es identidad, no cambia con el tema.
//   · Derecha: el formulario, que sí sigue el tema claro/oscuro.
// En móvil el panel de marca se OCULTA: apilado arriba empujaría el formulario fuera de la pantalla,
// y en un login lo urgente es escribir. Ahí queda el logotipo de texto encima del formulario.
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid flex-1 lg:grid-cols-2">
      {/* <aside>: contenido complementario, fuera del <main>. overflow-clip (no hidden): la
          decoración sobresale y una caja "hidden" todavía se puede desplazar por código. */}
      <aside className="relative isolate hidden flex-col items-center justify-center overflow-clip bg-navy px-12 py-16 text-white lg:flex">
        {/* Decoración: SOLO anillos finos, sin halos de luz. El logo tiene fondo marino PLANO: si
            detrás hubiera un degradado, el fondo de la imagen ya no coincidiría con lo que la rodea y
            se vería un recuadro. Los anillos pasan por FUERA de la imagen (su radio supera la mitad
            de la diagonal del logo), así que nunca la cruzan. */}
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute top-1/2 left-1/2 size-[40rem] -translate-1/2 rounded-full border border-white/10" />
          <div className="absolute top-1/2 left-1/2 size-[52rem] -translate-1/2 rounded-full border border-white/5" />
        </div>

        <Image
          src="/brand/salusvet-logo.png"
          alt="SalusVet: atención y diagnóstico veterinario"
          width={500}
          height={500}
          loading="eager" // Se ve apenas carga la página: no tiene sentido esperar al scroll
          sizes="28rem"
          // Misma máscara que en el hero: bordes difuminados para que la imagen se funda con el marino.
          className="h-auto w-full max-w-md [mask-composite:intersect] [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent),linear-gradient(to_bottom,transparent,black_5%,black_95%,transparent)]"
        />
        <p className="mt-6 max-w-sm text-center text-lg leading-relaxed text-white/90">
          Agenda citas, registra a tus mascotas y completa la pre-consulta desde un solo lugar.
        </p>
      </aside>

      <main className="relative flex items-center justify-center px-4 py-20">
        {/* Salida visible al sitio: sin esto, quien entra al login "por curiosidad" queda atrapado
            (el logo también lleva a "/", pero no todos saben que el logo es un enlace). */}
        <Link
          href="/"
          className="link-underline absolute top-5 left-4 flex items-center gap-1.5 text-sm text-muted hover:text-foreground sm:left-6"
        >
          <svg aria-hidden viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <path d="M12.5 15 7.5 10l5-5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Volver al inicio
        </Link>
        <div className="absolute top-4 right-4 sm:right-6">
          <ThemeToggle />
        </div>

        <div className="w-full max-w-sm rounded-xl border border-border bg-surface p-6 sm:p-8">
          {/* En escritorio el logo grande ya está a la izquierda: repetir el logotipo sería ruido. */}
          <div className="mb-6 text-center lg:hidden">
            <Wordmark className="text-3xl" />
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
