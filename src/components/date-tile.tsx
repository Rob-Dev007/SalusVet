import { CLINIC_TIME_ZONE, formatClinicTime } from "@/lib/clinic-time";

// HOJA DE CALENDARIO pequeña (tarjetas de cita del dueño y del veterinario): el día se reconoce
// antes de leer nada. Abajo, el día de la semana (dueño) o la HORA (veterinario: en una agenda la
// hora es lo primero que se busca). Todo en hora de la clínica.
const monthFormat = new Intl.DateTimeFormat("es", { timeZone: CLINIC_TIME_ZONE, month: "short" });
const dayFormat = new Intl.DateTimeFormat("es", { timeZone: CLINIC_TIME_ZONE, day: "numeric" });
const weekdayFormat = new Intl.DateTimeFormat("es", { timeZone: CLINIC_TIME_ZONE, weekday: "short" });

export function DateTile({ date, footer = "weekday", dim = false }: { date: Date; footer?: "weekday" | "time"; dim?: boolean }) {
  return (
    <div
      aria-hidden // El texto de la tarjeta ya dice la fecha completa para lectores de pantalla
      className={`flex w-14 shrink-0 flex-col items-center overflow-hidden rounded-xl bg-background text-center ring-1 ring-border sm:w-16 ${dim ? "opacity-70" : ""}`}
    >
      <span className="w-full bg-primary py-0.5 text-[10px] font-semibold tracking-wide text-primary-foreground uppercase sm:text-[11px] dark:bg-accent dark:text-accent-foreground">
        {monthFormat.format(date).replace(".", "")}
      </span>
      <span className="pt-1 font-display text-xl leading-none sm:text-2xl">{dayFormat.format(date)}</span>
      <span className={`pb-1.5 text-[11px] capitalize ${footer === "time" ? "font-semibold tabular-nums" : "text-muted"}`}>
        {footer === "time" ? formatClinicTime(date) : weekdayFormat.format(date).replace(".", "")}
      </span>
    </div>
  );
}
