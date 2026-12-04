import { cookies } from "next/headers";
import { Suspense } from "react";
import type { Role } from "@/generated/prisma/enums";
import { startOfClinicDay } from "@/lib/clinic-time";
import { countPendingForVet } from "@/server/appointments/appointment.service";
import { getOptionalUser } from "@/server/auth/session";
import { Sidebar, type SidebarItem } from "./sidebar";
import { SIDEBAR_COOKIE } from "@/lib/sidebar-cookie";

// Navegación por rol. Ocultar enlaces es COMODIDAD, no seguridad: cada página vuelve a verificar
// el rol con requireRole(), y cada acción con el servicio.
// "Mi cuenta" va al final en todos los roles: es lo que menos se usa y todos lo tienen.
const accountItem: SidebarItem = { href: "/account", label: "Mi cuenta", icon: "user" };

const navByRole: Record<Role, readonly SidebarItem[]> = {
  OWNER: [
    { href: "/pets", label: "Mascotas", icon: "paw" },
    { href: "/appointments", label: "Citas", icon: "calendar" },
    accountItem,
  ],
  VET: [
    { href: "/agenda", label: "Panel", icon: "dashboard" },
    { href: "/red-flags", label: "Alertas", icon: "alert" },
    accountItem,
  ],
  ADMIN: [{ href: "/red-flags", label: "Alertas", icon: "alert" }, accountItem],
};

const roleLabels: Record<Role, string> = {
  OWNER: "Dueño de mascota",
  VET: "Veterinario",
  ADMIN: "Administrador",
};

// Layout de la zona privada: barra lateral + contenido.
//   · El MARCO es estático. La barra depende de la sesión y de una cookie, así que va dentro de
//     <Suspense>, como exige cacheComponents; mientras llega se ve un esqueleto del mismo tamaño.
//   · El contenido deja a la izquierda el ancho de la barra (lg:pl-64), o el de la barra colapsada
//     (lg:pl-20) si <html> tiene data-sidebar="collapsed". Ese atributo lo pone theme-script ANTES
//     del primer pintado (leyendo la cookie) y lo actualiza la barra al colapsar: así ni el
//     contenido ni el esqueleto "saltan" mientras llega la barra real.
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-dvh transition-[padding] duration-300 ease-out lg:pl-64 lg:in-data-[sidebar=collapsed]:pl-20">
      <Suspense fallback={<SidebarSkeleton />}>
        <AppSidebar />
      </Suspense>
      {children}
    </div>
  );
}

async function AppSidebar() {
  const user = await getOptionalUser();
  if (!user) return null; // Sin sesión cada página redirige al login: no hay menú que mostrar

  const [cookieStore, pending] = await Promise.all([
    cookies(),
    // Insignia "Panel · 3": solo el veterinario tiene solicitudes que responder.
    user.role === "VET" ? countPendingForVet(user.id, startOfClinicDay()) : Promise.resolve(0),
  ]);

  const items = navByRole[user.role].map((item) => (item.href === "/agenda" ? { ...item, badge: pending } : item));

  return (
    <Sidebar
      items={items}
      user={{ name: user.name, roleLabel: roleLabels[user.role] }}
      initialCollapsed={cookieStore.get(SIDEBAR_COOKIE)?.value === "collapsed"}
    />
  );
}

// Misma forma que la barra real: barra superior en móvil, columna a la izquierda en escritorio.
function SidebarSkeleton() {
  return (
    <div aria-hidden>
      <div className="h-14 border-b border-border lg:hidden" />
      <div className="fixed inset-y-0 left-0 hidden w-64 border-r border-border bg-surface lg:block in-data-[sidebar=collapsed]:w-20" />
    </div>
  );
}
