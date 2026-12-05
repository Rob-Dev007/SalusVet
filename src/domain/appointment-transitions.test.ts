// TESTS DE LA MÁQUINA DE ESTADOS DE LAS CITAS.
//
// En vez de probar casos sueltos, probamos TODAS las combinaciones (5 estados × 5 estados × 2
// actores = 50) contra una lista explícita de lo permitido. Si alguien agrega una transición por
// error (por ejemplo, que el dueño pueda marcarse "atendido"), este test falla.
import { describe, expect, it } from "vitest";
import type { AppointmentStatus } from "@/generated/prisma/enums";
import {
  type AppointmentActor,
  availableTransitions,
  availableTransitionsAt,
  canTransition,
  canTransitionAt,
  timeBlockReason,
} from "./appointment-transitions";

const STATUSES: AppointmentStatus[] = ["PENDING", "CONFIRMED", "CANCELLED", "ATTENDED", "NO_SHOW"];
const ACTORS: AppointmentActor[] = ["OWNER", "VET"];

// La especificación, escrita a mano y a propósito DISTINTA de la tabla del código:
// si las dos coinciden, la tabla hace lo que decidimos.
const ALLOWED = new Set([
  "PENDING→CONFIRMED:VET",
  "PENDING→CANCELLED:OWNER",
  "PENDING→CANCELLED:VET",
  "CONFIRMED→ATTENDED:VET",
  "CONFIRMED→NO_SHOW:VET",
  "CONFIRMED→CANCELLED:OWNER",
  "CONFIRMED→CANCELLED:VET",
]);

const combinations = STATUSES.flatMap((from) =>
  STATUSES.flatMap((to) => ACTORS.map((actor) => [from, to, actor] as const)),
);

describe("canTransition", () => {
  it.each(combinations)("%s → %s por %s", (from, to, actor) => {
    expect(canTransition(from, to, actor)).toBe(ALLOWED.has(`${from}→${to}:${actor}`));
  });
});

describe("availableTransitions (los botones de la UI)", () => {
  it("el dueño solo puede cancelar una cita pendiente", () => {
    expect(availableTransitions("PENDING", "OWNER")).toEqual(["CANCELLED"]);
  });

  it("el vet puede confirmar o cancelar una cita pendiente", () => {
    expect(availableTransitions("PENDING", "VET")).toEqual(["CONFIRMED", "CANCELLED"]);
  });

  it.each(["CANCELLED", "ATTENDED", "NO_SHOW"] as const)("%s es terminal: nadie puede cambiarla", (status) => {
    for (const actor of ACTORS) expect(availableTransitions(status, actor)).toEqual([]);
  });
});

describe("reglas de tiempo", () => {
  const NOW = new Date("2026-12-03T15:00:00Z");
  const PAST = new Date("2026-12-02T15:00:00Z");
  const FUTURE = new Date("2026-12-04T15:00:00Z");

  it("una cita pendiente del pasado ya no se puede confirmar (el bug)", () => {
    expect(canTransitionAt("PENDING", "CONFIRMED", "VET", PAST, NOW)).toBe(false);
    expect(canTransitionAt("PENDING", "CONFIRMED", "VET", FUTURE, NOW)).toBe(true);
    expect(timeBlockReason("CONFIRMED", "VET", PAST, NOW)).toMatch(/ya pasó/);
  });

  it("exactamente a la hora de la cita cuenta como empezada", () => {
    expect(canTransitionAt("PENDING", "CONFIRMED", "VET", NOW, NOW)).toBe(false);
    expect(canTransitionAt("CONFIRMED", "NO_SHOW", "VET", NOW, NOW)).toBe(true);
  });

  it("el dueño cancela solo antes; la clínica también después (limpia solicitudes viejas)", () => {
    expect(canTransitionAt("PENDING", "CANCELLED", "OWNER", PAST, NOW)).toBe(false);
    expect(canTransitionAt("PENDING", "CANCELLED", "OWNER", FUTURE, NOW)).toBe(true);
    expect(canTransitionAt("PENDING", "CANCELLED", "VET", PAST, NOW)).toBe(true);
  });

  it("«no se presentó» solo después de la hora", () => {
    expect(canTransitionAt("CONFIRMED", "NO_SHOW", "VET", FUTURE, NOW)).toBe(false);
    expect(canTransitionAt("CONFIRMED", "NO_SHOW", "VET", PAST, NOW)).toBe(true);
  });

  it("atendida: NO antes del día de la cita (el bug: una cita del día 7 marcada atendida el 4)", () => {
    expect(canTransitionAt("CONFIRMED", "ATTENDED", "VET", FUTURE, NOW)).toBe(false); // Mañana
    expect(timeBlockReason("ATTENDED", "VET", FUTURE, NOW)).toMatch(/día de la cita/);
  });

  it("atendida: el mismo día sí, aunque falten horas (el paciente llegó temprano)", () => {
    const LATER_TODAY = new Date("2026-12-03T20:00:00Z"); //  15:00 en Loja, NOW son las 10:00
    expect(canTransitionAt("CONFIRMED", "ATTENDED", "VET", LATER_TODAY, NOW)).toBe(true);
    expect(canTransitionAt("CONFIRMED", "ATTENDED", "VET", PAST, NOW)).toBe(true);
  });

  it("atendida: el día se cuenta en hora de la clínica, no en UTC", () => {
    // 03:00 UTC del día 4 son las 22:00 del día 3 en Loja: sigue siendo HOY para la clínica.
    const TONIGHT = new Date("2026-12-04T03:00:00Z");
    expect(canTransitionAt("CONFIRMED", "ATTENDED", "VET", TONIGHT, NOW)).toBe(true);
  });

  it("los botones respetan el tiempo: pendiente del pasado → solo cancelar (vet), nada (dueño)", () => {
    expect(availableTransitionsAt("PENDING", "VET", PAST, NOW)).toEqual(["CANCELLED"]);
    expect(availableTransitionsAt("PENDING", "OWNER", PAST, NOW)).toEqual([]);
    // Confirmada de mañana: ni atendida ni "no se presentó" todavía; solo cancelar.
    expect(availableTransitionsAt("CONFIRMED", "VET", FUTURE, NOW)).toEqual(["CANCELLED"]);
  });

  it("el tiempo nunca habilita lo que la tabla prohíbe", () => {
    expect(canTransitionAt("CANCELLED", "CONFIRMED", "VET", FUTURE, NOW)).toBe(false);
    expect(canTransitionAt("PENDING", "CONFIRMED", "OWNER", FUTURE, NOW)).toBe(false);
  });
});
