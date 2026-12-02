// TESTS DEL PANEL DEL VET: qué vista abre una URL y qué citas entran en cada vista.
import { describe, expect, it } from "vitest";
import { DASHBOARD_VIEWS, parseDashboardView, summaryRanges, viewFilter } from "./vet-dashboard";

// Medianoche del 1 de diciembre de 2026 en Loja (UTC−5) = 05:00 UTC.
const TODAY = new Date("2026-12-01T05:00:00.000Z");
const TOMORROW = "2026-12-02T05:00:00.000Z";

describe("parseDashboardView", () => {
  it.each(Object.keys(DASHBOARD_VIEWS))("acepta la vista «%s»", (view) => {
    expect(parseDashboardView(view)).toBe(view);
  });

  // La URL la escribe cualquiera: nada de esto debe romper la página.
  it.each([undefined, "", "HOY", "hackeo", "toString", "__proto__", ["hoy"], 1])("«%s» cae en «hoy»", (value) => {
    expect(parseDashboardView(value)).toBe("hoy");
  });
});

describe("viewFilter", () => {
  it("hoy: de medianoche a medianoche, con TODOS los estados", () => {
    const filter = viewFilter("hoy", TODAY);
    expect(filter.from?.toISOString()).toBe(TODAY.toISOString());
    expect(filter.to?.toISOString()).toBe(TOMORROW);
    expect(filter.statuses).toBeUndefined();
  });

  it("por confirmar: solo PENDING desde hoy (las de ayer ya no se confirman)", () => {
    expect(viewFilter("por-confirmar", TODAY)).toMatchObject({ from: TODAY, statuses: ["PENDING"], order: "asc" });
  });

  it("próximas: desde mañana, solo las que ocupan turno", () => {
    const filter = viewFilter("proximas", TODAY);
    expect(filter.from?.toISOString()).toBe(TOMORROW);
    expect(filter.statuses).toEqual(["PENDING", "CONFIRMED"]);
  });

  it("historial: antes de hoy, lo más reciente primero y con tope", () => {
    expect(viewFilter("historial", TODAY)).toMatchObject({ to: TODAY, order: "desc", limit: 50 });
  });
});

describe("summaryRanges", () => {
  it("la semana próxima son los 7 días DESPUÉS de hoy", () => {
    const { nextWeek } = summaryRanges(TODAY);
    expect(nextWeek.from.toISOString()).toBe(TOMORROW);
    expect(nextWeek.to.toISOString()).toBe("2026-12-09T05:00:00.000Z");
  });
});
