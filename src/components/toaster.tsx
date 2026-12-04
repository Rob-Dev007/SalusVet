"use client";

// NOTIFICACIONES EMERGENTES ("toasts"): avisos breves que aparecen en una esquina y se van solos.
// Sirven para CONFIRMAR una acción que salió bien ("Registramos a Firulais") sin interrumpir:
// no tapan el formulario ni obligan a cerrar nada. Los errores, en cambio, van JUNTO al campo o en
// el formulario (FormAlert), porque el usuario necesita verlos mientras los corrige.
//
// ¿Por qué un "store" fuera de React y no un Context?
//   · Cualquier archivo puede llamar a toast.success("…") como una función normal, sin hooks ni
//     providers que envolver.
//   · <Toaster /> se SUSCRIBE al store con useSyncExternalStore: el mismo patrón que theme-toggle.tsx
//     (allí el estado externo era localStorage; aquí es una lista en memoria).
// Es la misma idea de librerías como sonner o react-hot-toast, en ~100 líneas que puedes leer enteras.
import { useEffect, useSyncExternalStore } from "react";

type ToastTone = "success" | "error";
type Toast = { id: number; tone: ToastTone; title: string; description?: string };

const DURATION_MS = 5000; // Tiempo suficiente para leer una línea y media sin apuro

// ---- STORE (vive en el módulo: hay UNA lista para toda la pestaña) --------------------------
let toasts: Toast[] = [];
let nextId = 1;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((notify) => notify());
}

function dismiss(id: number) {
  // Se crea un array NUEVO (no se modifica el existente): useSyncExternalStore compara por
  // referencia; si fuera el mismo array, React no se enteraría del cambio.
  toasts = toasts.filter((toast) => toast.id !== id);
  emit();
}

function show(tone: ToastTone, title: string, description?: string) {
  const id = nextId++;
  // Máximo 3 a la vez: si se acumulan, se descartan los más viejos (una pila de 10 avisos ya no avisa).
  toasts = [...toasts.slice(-2), { id, tone, title, description }];
  emit();
  setTimeout(() => dismiss(id), DURATION_MS);
}

// AVISO PARA DESPUÉS DE RECARGAR. La lista vive en memoria: una navegación COMPLETA (la que se
// hace al iniciar o cerrar sesión) la borra. toast.afterReload() lo guarda en sessionStorage y el
// <Toaster> de la página nueva lo muestra al montarse. sessionStorage y no localStorage: muere con
// la pestaña, así un aviso viejo nunca aparece días después.
const FLASH_KEY = "salusvet-flash";

function saveFlash(tone: ToastTone, title: string, description?: string) {
  try {
    sessionStorage.setItem(FLASH_KEY, JSON.stringify({ tone, title, description }));
  } catch {
    // Almacenamiento bloqueado (modo privado estricto): el aviso se pierde, la navegación no.
  }
}

function takeFlash() {
  try {
    const raw = sessionStorage.getItem(FLASH_KEY);
    if (!raw) return;
    sessionStorage.removeItem(FLASH_KEY); // Se muestra UNA vez
    const flash = JSON.parse(raw) as Partial<Toast>;
    if (typeof flash.title === "string") show(flash.tone === "error" ? "error" : "success", flash.title, flash.description);
  } catch {
    // JSON dañado o almacenamiento bloqueado: no hay aviso que mostrar.
  }
}

// API pública: toast.success("Cita solicitada", "Te avisaremos cuando la confirmen").
export const toast = {
  success: (title: string, description?: string) => show("success", title, description),
  error: (title: string, description?: string) => show("error", title, description),
  afterReload: (title: string, description?: string) => saveFlash("success", title, description),
};

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => listeners.delete(notify);
}
const getSnapshot = () => toasts;
const emptyList: Toast[] = [];
const getServerSnapshot = () => emptyList; // En el servidor nunca hay toasts

// ---- COMPONENTE: se monta UNA vez, en el layout raíz ------------------------------------------
export function Toaster() {
  const list = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  // Al cargar la página: ¿quedó un aviso pendiente de la página anterior? (ver afterReload)
  useEffect(takeFlash, []);

  return (
    // Región "viva" SIEMPRE presente en el HTML (aunque vacía). Los lectores de pantalla solo
    // anuncian cambios dentro de una región que ya existía; si la creáramos junto con el aviso, a
    // veces no lo leerían. role="status" = aviso cortés: espera a que el usuario termine de oír lo
    // que estaba oyendo.
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-end gap-3 sm:inset-x-auto sm:right-6 sm:bottom-6"
    >
      {list.map((item) => (
        // pointer-events-auto: el contenedor deja pasar los clics (no bloquea la página), pero cada
        // aviso sí se puede tocar (botón cerrar).
        <div
          key={item.id}
          className="toast-in pointer-events-auto relative flex w-full overflow-hidden items-start gap-3 rounded-xl border border-border bg-background p-4 shadow-xl shadow-black/10 sm:w-96"
        >
          <span
            aria-hidden
            className={`grid size-8 shrink-0 place-items-center rounded-full ${
              item.tone === "success" ? "bg-accent text-brand" : "bg-danger/10 text-danger"
            }`}
          >
            <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
              {item.tone === "success" ? <path d="m5 10.5 3.2 3L15 7" /> : <path d="M10 6v5M10 14h.01" />}
            </svg>
          </span>

          <div className="min-w-0 flex-1 pt-0.5">
            <p className="text-sm font-semibold">{item.title}</p>
            {item.description && <p className="mt-1 text-sm leading-relaxed text-muted">{item.description}</p>}
          </div>

          <button
            type="button"
            onClick={() => dismiss(item.id)}
            aria-label="Cerrar aviso"
            className="-m-1 grid size-7 shrink-0 place-items-center rounded-md text-muted hover:bg-surface hover:text-foreground"
          >
            <svg aria-hidden viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
              <path d="M5 5l10 10M15 5 5 15" />
            </svg>
          </button>

          {/* Barra de tiempo: se vacía en 5 s. Le dice al usuario "esto se va solo" sin palabras. */}
          <span
            aria-hidden
            className={`toast-timer absolute inset-x-0 bottom-0 h-0.5 origin-left rounded-b-xl ${
              item.tone === "success" ? "bg-primary" : "bg-danger"
            }`}
            style={{ animationDuration: `${DURATION_MS}ms` }}
          />
        </div>
      ))}
    </div>
  );
}
