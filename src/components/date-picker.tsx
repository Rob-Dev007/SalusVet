"use client";

// SELECTOR DE FECHA con el diseño de la app.
//
// ¿Por qué no <input type="date">? Su calendario lo dibuja el NAVEGADOR (gris en Chrome, una rueda
// en iPhone...) y no acepta estilos: desentonaba con el resto de la página. Este componente:
//   · Se ve como los demás campos (mismo borde, mismo foco, rojo si hay error).
//   · Abre un calendario propio: semanas desde el lunes, hoy marcado, días fuera de rango apagados.
//   · Vista de AÑOS (clic en el título): elegir un nacimiento de 2019 sin retroceder 80 meses.
//   · Teclado: flechas (día / semana), RePág/AvPág (mes), Inicio/Fin (semana), Enter, Escape.
//
// El valor viaja en un <input type="hidden" name=...> con el MISMO formato que el input nativo
// ("2026-12-04"): la Server Action y la validación con Zod no cambian.
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { icons } from "@/components/icons";
import { inputClass } from "@/components/form";
import {
  type CalendarDate,
  addDays,
  addMonths,
  isOutOfRange,
  monthGrid,
  parseISODate,
  toISODate,
} from "@/lib/calendar";
import { clinicDayKey } from "@/lib/clinic-time";

const WEEKDAYS = ["L", "M", "X", "J", "V", "S", "D"];
const WEEKDAY_NAMES = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];

// Fechas de calendario → se formatean en UTC (ver lib/calendar): el día nunca se corre.
const utc = (d: CalendarDate) => new Date(Date.UTC(d.year, d.month, d.day));
const fieldFormat = new Intl.DateTimeFormat("es", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short", year: "numeric" });
const titleFormat = new Intl.DateTimeFormat("es", { timeZone: "UTC", month: "long", year: "numeric" });
// "diciembre de 2026" → "Diciembre de 2026". (La clase CSS capitalize daría "Diciembre De 2026".)
const monthTitle = (d: CalendarDate) => {
  const text = titleFormat.format(utc(d));
  return text.charAt(0).toUpperCase() + text.slice(1);
};
const dayLabelFormat = new Intl.DateTimeFormat("es", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric" });

export function DatePicker({
  id,
  name,
  defaultValue,
  min: minProp,
  max: maxProp,
  placeholder = "Elige una fecha",
  optional = false,
  invalid = false,
  describedBy,
  onValueChange,
}: {
  id: string;
  name: string;
  defaultValue?: string;
  min?: string; //  "AAAA-MM-DD" (incluido) o "today": hoy en la clínica
  max?: string;
  placeholder?: string;
  optional?: boolean; // Muestra "Borrar" (el campo puede quedar vacío)
  invalid?: boolean;
  describedBy?: string;
  onValueChange?: (value: string) => void;
}) {
  const today = clinicDayKey(new Date()); // "Hoy" según la clínica, no según el navegador
  const min = minProp === "today" ? today : minProp;
  const max = maxProp === "today" ? today : maxProp;
  const [value, setValue] = useState(() => (parseISODate(defaultValue) ? defaultValue! : ""));
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"days" | "years">("days");
  // Día con el FOCO dentro del calendario (se mueve con el teclado). Al abrir: el elegido o hoy.
  const [focused, setFocused] = useState<CalendarDate>(() => initialFocus(value, min, max));
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const dialogId = useId();

  const selected = parseISODate(value);

  function openCalendar() {
    setFocused(initialFocus(value, min, max));
    setMode("days");
    setOpen(true);
  }

  function close(returnFocus = true) {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  }

  function choose(iso: string) {
    if (isOutOfRange(iso, min, max)) return;
    setValue(iso);
    onValueChange?.(iso);
    close();
  }

  // Clic fuera del calendario → se cierra (sin robar el foco a lo que se tocó).
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) close(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  // El foco del teclado sigue al día "focused" (patrón roving tabindex: un solo día es tabulable).
  useEffect(() => {
    if (open && mode === "days") {
      gridRef.current?.querySelector<HTMLButtonElement>(`[data-iso="${toISODate(focused)}"]`)?.focus();
    }
  }, [open, mode, focused]);

  function onGridKeyDown(event: KeyboardEvent) {
    const moves: Record<string, () => CalendarDate> = {
      ArrowLeft: () => addDays(focused, -1),
      ArrowRight: () => addDays(focused, 1),
      ArrowUp: () => addDays(focused, -7),
      ArrowDown: () => addDays(focused, 7),
      PageUp: () => addMonths(focused, -1),
      PageDown: () => addMonths(focused, 1),
      Home: () => addDays(focused, -((utc(focused).getUTCDay() + 6) % 7)),
      End: () => addDays(focused, 6 - ((utc(focused).getUTCDay() + 6) % 7)),
    };
    if (moves[event.key]) {
      event.preventDefault();
      setFocused(moves[event.key]());
    } else if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  }

  const grid = monthGrid(focused.year, focused.month);
  const canGoBack = !min || toISODate({ year: focused.year, month: focused.month, day: 1 }) > min;
  const canGoForward = !max || toISODate(addMonths({ year: focused.year, month: focused.month, day: 1 }, 1)) <= max;
  const todayAllowed = !isOutOfRange(today, min, max);

  return (
    <div ref={rootRef} className="relative">
      <input type="hidden" name={name} value={value} />

      {/* El "campo": un botón con la apariencia de los demás inputs. aria-invalid lo marca en rojo
          (y useActionForm le da el foco si es el primer campo con error). */}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        onClick={() => (open ? close() : openCalendar())}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" && !open) {
            event.preventDefault();
            openCalendar();
          }
        }}
        // combobox + popup "dialog": el patrón accesible de "campo que abre un calendario" (y, a
        // diferencia de un botón simple, admite aria-invalid).
        role="combobox"
        aria-haspopup="dialog"
        aria-controls={dialogId}
        aria-expanded={open}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className={`${inputClass(invalid)} flex items-center gap-2 text-left`}
      >
        <icons.calendar className="size-4 text-muted" />
        <span className={`min-w-0 flex-1 truncate ${selected ? "" : "text-muted"}`}>
          {selected ? fieldFormat.format(utc(selected)).replace(/\./g, "") : placeholder}
        </span>
        <icons.chevronLeft className={`size-4 text-muted transition-transform ${open ? "rotate-90" : "-rotate-90"}`} />
      </button>

      {open && (
        <div
          id={dialogId}
          role="dialog"
          aria-modal="false"
          aria-labelledby={titleId}
          className="date-picker-in absolute top-full left-0 z-40 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-border bg-background p-3 shadow-2xl shadow-navy/20"
          onKeyDown={(event) => event.key === "Escape" && close()}
        >
          {/* Cabecera: mes anterior · título (abre los años) · mes siguiente */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setFocused(mode === "days" ? addMonths(focused, -1) : { ...focused, year: focused.year - 12 })}
              disabled={mode === "days" && !canGoBack}
              aria-label={mode === "days" ? "Mes anterior" : "Años anteriores"}
              className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-foreground disabled:opacity-30"
            >
              <icons.chevronLeft className="size-4" />
            </button>
            <button
              id={titleId}
              type="button"
              onClick={() => setMode(mode === "days" ? "years" : "days")}
              aria-label={mode === "days" ? `${monthTitle(focused)}. Elegir año` : "Volver a los días"}
              className="rounded-lg px-2 py-1 text-sm font-semibold hover:bg-surface"
            >
              {mode === "days" ? monthTitle(focused) : `${yearPage(focused.year)} – ${yearPage(focused.year) + 11}`}
            </button>
            <button
              type="button"
              onClick={() => setFocused(mode === "days" ? addMonths(focused, 1) : { ...focused, year: focused.year + 12 })}
              disabled={mode === "days" && !canGoForward}
              aria-label={mode === "days" ? "Mes siguiente" : "Años siguientes"}
              className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-foreground disabled:opacity-30"
            >
              <icons.chevronLeft className="size-4 rotate-180" />
            </button>
          </div>

          {mode === "days" ? (
            <div ref={gridRef} role="grid" aria-labelledby={titleId} onKeyDown={onGridKeyDown} className="mt-2">
              <div role="row" className="grid grid-cols-7">
                {WEEKDAYS.map((label, index) => (
                  <span key={label} role="columnheader" aria-label={WEEKDAY_NAMES[index]} className="py-1 text-center text-[11px] font-semibold text-muted">
                    {label}
                  </span>
                ))}
              </div>
              {grid.map((week, weekIndex) => (
                <div key={weekIndex} role="row" className="grid grid-cols-7">
                  {week.map((day, dayIndex) => {
                    if (day === null) return <span key={`empty-${dayIndex}`} role="gridcell" />;
                    const date = { year: focused.year, month: focused.month, day };
                    const iso = toISODate(date);
                    const disabled = isOutOfRange(iso, min, max);
                    const isSelected = iso === value;
                    const isToday = iso === today;
                    return (
                      <span key={iso} role="gridcell" aria-selected={isSelected}>
                        <button
                          type="button"
                          data-iso={iso}
                          tabIndex={iso === toISODate(focused) ? 0 : -1}
                          disabled={disabled}
                          onClick={() => choose(iso)}
                          aria-label={`${dayLabelFormat.format(utc(date))}${isToday ? " (hoy)" : ""}`}
                          className={`mx-auto flex size-9 items-center justify-center rounded-xl text-sm tabular-nums transition-colors disabled:cursor-not-allowed disabled:opacity-30 ${
                            isSelected
                              ? "bg-primary font-semibold text-primary-foreground shadow-sm shadow-primary/30"
                              : isToday
                                ? "font-semibold text-brand ring-1 ring-primary/60 hover:bg-accent"
                                : "hover:bg-accent hover:text-accent-foreground"
                          }`}
                        >
                          {day}
                        </button>
                      </span>
                    );
                  })}
                </div>
              ))}
            </div>
          ) : (
            // VISTA DE AÑOS: 12 por página. Elegir uno vuelve a los días, en ese año.
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {Array.from({ length: 12 }, (_, i) => yearPage(focused.year) + i).map((year) => {
                const outside = Boolean((min && `${year}-12-31` < min) || (max && `${year}-01-01` > max));
                return (
                  <button
                    key={year}
                    type="button"
                    disabled={outside}
                    onClick={() => {
                      setFocused(clampToRange(addMonths({ ...focused, year }, 0), min, max));
                      setMode("days");
                    }}
                    className={`rounded-xl py-2 text-sm tabular-nums transition-colors disabled:opacity-30 ${
                      year === focused.year ? "bg-primary font-semibold text-primary-foreground" : "hover:bg-accent hover:text-accent-foreground"
                    }`}
                  >
                    {year}
                  </button>
                );
              })}
            </div>
          )}

          {/* Pie: atajos */}
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3">
            {optional && value ? (
              <button
                type="button"
                onClick={() => {
                  setValue("");
                  onValueChange?.("");
                  close();
                }}
                className="rounded-lg px-2 py-1 text-xs font-medium text-muted hover:bg-surface hover:text-danger"
              >
                Borrar
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              disabled={!todayAllowed}
              onClick={() => choose(today)}
              className="rounded-lg px-2 py-1 text-xs font-semibold text-brand hover:bg-accent disabled:opacity-30"
            >
              Hoy
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// Primer año de la "página" de 12 años que contiene `year` (2026 → la página 2016–2027).
function yearPage(year: number) {
  return Math.floor(year / 12) * 12;
}

function clampToRange(date: CalendarDate, min?: string, max?: string): CalendarDate {
  const iso = toISODate(date);
  if (min && iso < min) return parseISODate(min)!;
  if (max && iso > max) return parseISODate(max)!;
  return date;
}

// Al abrir: la fecha elegida; si no hay, hoy (ajustado al rango permitido).
function initialFocus(value: string, min?: string, max?: string): CalendarDate {
  const base = parseISODate(value) ?? parseISODate(clinicDayKey(new Date()))!;
  return clampToRange(base, min, max);
}
