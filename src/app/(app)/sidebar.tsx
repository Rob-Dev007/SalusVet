"use client";

// BARRA LATERAL de la zona privada (estilo SaaS).
//   · Escritorio (lg+): fija a la izquierda. Se COLAPSA a solo íconos con el botón del borde; la
//     preferencia se guarda en una cookie, así el servidor la pinta bien desde el primer instante
//     (con localStorage, el servidor no la conoce y la barra "saltaría" al cargar).
//   · Móvil: barra superior con botón ☰. La barra lateral entra DESLIZÁNDOSE desde la izquierda
//     sobre un fondo oscuro; se cierra con Escape, tocando el fondo o al navegar.
//
// Es Client Component por usePathname (enlace activo) y useState (colapsar / abrir). Lo que depende
// de la sesión (qué enlaces, nombre, insignias) lo decide el SERVIDOR y llega como props.
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { type IconName, icons } from "@/components/icons";
import { ThemeToggle } from "@/components/theme-toggle";
import { authClient } from "@/lib/auth-client";
import { SIDEBAR_COOKIE } from "@/lib/sidebar-cookie";

export type SidebarItem = { href: string; label: string; icon: IconName; badge?: number };
export type SidebarUser = { name: string; roleLabel: string };

// Activo si es la ruta exacta o una subruta (/appointments/abc sigue activando "Citas").
// El "/" final evita que "/pets-archive" active "/pets".
function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

// "Dra. Laura Méndez" → "LM" (se salta el título). Para el avatar.
function initials(name: string) {
  const words = name.trim().split(/\s+/).filter((word) => !/^dra?\.?$/i.test(word));
  return (words[0]?.[0] ?? "") + (words[1]?.[0] ?? "");
}

export function Sidebar({
  items,
  user,
  initialCollapsed,
}: {
  items: readonly SidebarItem[];
  user: SidebarUser;
  initialCollapsed: boolean;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const [open, setOpen] = useState(false); // Solo móvil

  // Al navegar, el panel móvil se cierra solo. Se compara con la ruta anterior DURANTE el render
  // (patrón recomendado por React) en vez de un useEffect, que pintaría un cuadro de más abierto.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  // Panel móvil abierto: Escape lo cierra y la página de atrás no se desplaza.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  function toggleCollapsed() {
    const next = !collapsed;
    setCollapsed(next);
    // Un año. SameSite=Lax: la cookie no viaja en peticiones que vienen de otros sitios.
    document.cookie = `${SIDEBAR_COOKIE}=${next ? "collapsed" : "expanded"}; path=/; max-age=31536000; samesite=lax`;
    // El layout mueve el contenido según <html data-sidebar> (lo pone theme-script al cargar).
    if (next) document.documentElement.dataset.sidebar = "collapsed";
    else delete document.documentElement.dataset.sidebar;
  }

  return (
    <>
      {/* BARRA SUPERIOR (solo móvil) */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background/85 px-4 backdrop-blur-md lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-controls="app-sidebar"
          aria-label="Abrir menú"
          className="-ml-2 rounded-lg p-2 text-foreground hover:bg-surface"
        >
          <icons.menu className="size-6" />
        </button>
        <Brand />
      </header>

      {/* FONDO del panel móvil: oscurece y difumina la página; tocarlo cierra. */}
      <div
        aria-hidden
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-40 bg-navy/40 backdrop-blur-sm transition-opacity duration-300 lg:hidden ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        id="app-sidebar"
        data-collapsed={collapsed || undefined}
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-border bg-surface transition-[translate,width] duration-300 ease-out lg:translate-x-0 ${
          open ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        } ${collapsed ? "lg:w-20" : "lg:w-64"}`}
      >
        {/* Marca + cerrar (móvil) */}
        <div className={`flex h-16 shrink-0 items-center gap-3 px-5 ${collapsed ? "lg:justify-center lg:px-0" : ""}`}>
          <Brand compact={collapsed} />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Cerrar menú"
            className="ml-auto rounded-lg p-2 text-muted hover:bg-background hover:text-foreground lg:hidden"
          >
            <icons.close />
          </button>
        </div>

        {/* Colapsar (solo escritorio): botón redondo montado sobre el borde. */}
        <button
          type="button"
          onClick={toggleCollapsed}
          aria-label={collapsed ? "Expandir menú" : "Colapsar menú"}
          aria-expanded={!collapsed}
          aria-controls="app-sidebar"
          className="absolute top-5 -right-3 z-10 hidden size-6 items-center justify-center rounded-full border border-border bg-background text-muted shadow-sm hover:border-primary hover:text-brand lg:flex"
        >
          <icons.chevronLeft className={`size-3.5 transition-transform duration-300 ${collapsed ? "rotate-180" : ""}`} />
        </button>

        <nav aria-label="Principal" className="mt-2 flex-1 overflow-y-auto px-3">
          <p className={`mb-2 px-3 text-[11px] font-semibold tracking-[0.12em] text-muted uppercase ${collapsed ? "lg:sr-only" : ""}`}>
            Menú
          </p>
          <ul className="flex flex-col gap-1">
            {items.map((item) => (
              <li key={item.href}>
                <NavLink item={item} active={isActive(pathname, item.href)} collapsed={collapsed} />
              </li>
            ))}
          </ul>
        </nav>

        {/* PIE: tema + tarjeta del usuario */}
        <div className="shrink-0 border-t border-border p-3">
          <div className={`mb-3 flex items-center justify-between px-2 ${collapsed ? "lg:justify-center lg:px-0" : ""}`}>
            <span className={`text-xs text-muted ${collapsed ? "lg:hidden" : ""}`}>Apariencia</span>
            {/* Colapsada (solo escritorio) no cabe el texto: versión de solo ícono. En el panel
                móvil la barra nunca está colapsada, por eso todo va con el prefijo lg:. */}
            <span className={`inline-flex ${collapsed ? "lg:hidden" : ""}`}>
              <ThemeToggle />
            </span>
            {collapsed && (
              <span className="hidden lg:inline-flex">
                <ThemeToggle compact />
              </span>
            )}
          </div>
          <UserCard user={user} collapsed={collapsed} />
        </div>
      </aside>
    </>
  );
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    // El logo SIEMPRE lleva al sitio ("/"): la convención que todo usuario espera.
    <Link href="/" className="flex min-w-0 items-center gap-2.5" aria-label="SalusVet, ir al inicio">
      {/* El PNG tiene el fondo marino de la marca: dentro de un cuadrado redondeado parece un ícono de app. */}
      <span className="relative size-9 shrink-0 overflow-hidden rounded-xl bg-navy shadow-md ring-1 shadow-navy/30 ring-white/10">
        {/* Zoom sobre el CÍRCULO de los animales (está arriba del centro del PNG): a 36 px el
            logo completo, con el texto, no se distingue. translate va antes que scale (orden de
            las propiedades CSS individuales), por eso se mide en píxeles sin escalar. */}
        <Image src="/brand/salusvet-logo.png" alt="" fill sizes="72px" className="translate-y-[15.5%] scale-[1.55] object-contain" />
      </span>
      <span className={`flex min-w-0 flex-col leading-none ${compact ? "lg:hidden" : ""}`}>
        <span className="font-display text-lg tracking-tight text-brand">SalusVet</span>
        <span className="mt-0.5 text-[11px] text-muted">Clínica veterinaria</span>
      </span>
    </Link>
  );
}

function NavLink({ item, active, collapsed }: { item: SidebarItem; active: boolean; collapsed: boolean }) {
  const Icon = icons[item.icon];
  const badge = item.badge && item.badge > 0 ? (item.badge > 99 ? "99+" : String(item.badge)) : null;

  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      // Colapsada no se ve el texto: el tooltip nativo (title) y el aria-label lo dicen.
      title={collapsed ? item.label : undefined}
      aria-label={badge ? `${item.label} (${badge} pendientes)` : undefined}
      className={`group relative flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${
        active
          ? "bg-background text-brand shadow-sm ring-1 ring-border"
          : "text-muted hover:bg-background/70 hover:text-foreground"
      } ${collapsed ? "lg:justify-center lg:px-0" : ""}`}
    >
      {/* Indicador del enlace activo: barrita de la marca pegada al borde izquierdo. */}
      <span
        aria-hidden
        className={`absolute top-1/2 -left-3 h-6 w-1 -translate-y-1/2 rounded-r-full bg-primary transition-opacity ${
          active ? "opacity-100" : "opacity-0"
        }`}
      />
      <Icon className={`size-5 transition-transform group-hover:scale-110 ${active ? "text-primary dark:text-brand" : ""}`} />
      <span className={`truncate ${collapsed ? "lg:sr-only" : ""}`}>{item.label}</span>
      {badge && (
        <span
          className={`ml-auto rounded-full bg-amber-500 px-2 py-0.5 text-[11px] leading-none font-semibold text-white tabular-nums ${
            collapsed ? "lg:absolute lg:top-1 lg:right-2 lg:ml-0 lg:px-1.5" : ""
          }`}
        >
          {badge}
        </span>
      )}
    </Link>
  );
}

function UserCard({ user, collapsed }: { user: SidebarUser; collapsed: boolean }) {
  const [leaving, setLeaving] = useState(false);

  async function signOut() {
    setLeaving(true);
    // Borra la fila de Session en la BD y la cookie: esa sesión deja de valer AL INSTANTE.
    await authClient.signOut();
    // Navegación COMPLETA (no router.push): descarta la caché del router, que tiene páginas de esta
    // sesión. Si otra persona entra después en el mismo navegador, no ve nada de la anterior.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a propósito: ver arriba
    window.location.assign("/sign-in");
  }

  return (
    <div className={`flex items-center gap-3 rounded-xl bg-background p-2 ring-1 ring-border ${collapsed ? "lg:flex-col lg:gap-2" : ""}`}>
      <span
        aria-hidden
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-primary to-navy text-xs font-semibold text-white uppercase"
        title={collapsed ? user.name : undefined}
      >
        {initials(user.name)}
      </span>
      <span className={`min-w-0 flex-1 ${collapsed ? "lg:hidden" : ""}`}>
        <span className="block truncate text-sm font-medium">{user.name}</span>
        <span className="block truncate text-xs text-muted">{user.roleLabel}</span>
      </span>
      <button
        type="button"
        onClick={signOut}
        disabled={leaving}
        aria-label="Cerrar sesión"
        title="Cerrar sesión"
        className="rounded-lg p-2 text-muted hover:bg-danger/10 hover:text-danger"
      >
        <icons.logout className="size-[18px]" />
      </button>
    </div>
  );
}
