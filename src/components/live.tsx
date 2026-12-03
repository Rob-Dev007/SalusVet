"use client";

// PIEZAS "VIVAS" (panel del vet y citas del dueño): lo único que necesita JavaScript en el navegador.
// El resto del panel es HTML del servidor; estas islas pequeñas se actualizan solas.
//
// Hidratación: el servidor pinta el texto con SU hora y el navegador lo recalcula con la suya.
// Pueden diferir unos segundos, así que el primer valor llega como prop desde el servidor
// (`now`) y el reloj del navegador toma el control recién en el useEffect: sin desajustes.
import { useEffect, useState } from "react";
import { CLINIC_TIME_ZONE } from "@/lib/clinic-time";
import { timeUntil } from "@/lib/relative-time";

// Un "tic" cada `ms`. Arranca con la hora que mandó el servidor.
function useNow(initial: string, ms: number) {
  const [now, setNow] = useState(() => new Date(initial));
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

const clockFormat = new Intl.DateTimeFormat("es", {
  timeZone: CLINIC_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

// Reloj de la clínica (hora de Loja, no la del navegador del usuario).
export function LiveClock({ now: initial }: { now: string }) {
  const now = useNow(initial, 15_000);
  const [hours, minutes] = clockFormat.format(now).split(":");
  return (
    <time dateTime={now.toISOString()} className="tabular-nums">
      {hours}
      {/* Los dos puntos "laten" como en un reloj digital. */}
      <span className="animate-pulse">:</span>
      {minutes}
    </time>
  );
}

// "en 1 h 20 min" hasta la próxima cita. Se refresca cada 30 s.
export function Countdown({ at, now: initial }: { at: string; now: string }) {
  const now = useNow(initial, 30_000);
  return <>{timeUntil(new Date(at), now)}</>;
}

// Número que SUBE desde 0 al aparecer (efecto de los paneles SaaS). Si el sistema pide reducir
// movimiento, se muestra el valor final directamente. El HTML del servidor ya trae el valor real:
// sin JavaScript (o para un lector de pantalla) el número es correcto desde el inicio.
export function CountUp({ value, duration = 700 }: { value: number; duration?: number }) {
  const [shown, setShown] = useState(value);
  useEffect(() => {
    if (value === 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const start = performance.now();
    const tick = (time: number) => {
      const t = Math.min((time - start) / duration, 1);
      const eased = 1 - (1 - t) ** 3; // ease-out: rápido al inicio, frena al llegar
      setShown(Math.round(eased * value));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, duration]);

  return (
    <span className="tabular-nums">
      {shown}
    </span>
  );
}
