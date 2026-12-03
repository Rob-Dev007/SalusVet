// TESTS DEL PANEL DEL VET: qué vista abre una URL y qué citas entran en cada vista.
import { describe, expect, it } from "vitest";
import { DASHBOARD_VIEWS, dayProgress, parseDashboardView, summaryRanges, viewFilter, weekBuckets } from "./vet-dashboard";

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

describe("weekBuckets", () => {
  it("devuelve 7 días seguidos desde hoy, también los vacíos", () => {
    const buckets = weekBuckets(TODAY, []);
    expect(buckets.map((b) => b.key)).toEqual([
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
      "2026-12-06",
      "2026-12-07",
    ]);
    expect(buckets.every((b) => b.count === 0)).toBe(true);
  });

  it("cuenta por día de la CLÍNICA: las 23:30 en Loja siguen siendo ese día aunque en UTC ya sea mañana", () => {
    const buckets = weekBuckets(TODAY, [
      new Date("2026-12-01T14:00:00Z"), // 09:00 del 1
      new Date("2026-12-02T04:30:00Z"), // 23:30 del 1 en Loja (en UTC ya es el 2)
      new Date("2026-12-03T15:00:00Z"), // 10:00 del 3
    ]);
    expect(buckets[0].count).toBe(2);
    expect(buckets[1].count).toBe(0);
    expect(buckets[2].count).toBe(1);
  });

  it("ignora fechas fuera del rango", () => {
    const buckets = weekBuckets(TODAY, [new Date("2026-11-30T15:00:00Z"), new Date("2026-12-20T15:00:00Z")]);
    expect(buckets.reduce((sum, b) => sum + b.count, 0)).toBe(0);
  });
});

describe("dayProgress", () => {
  it("día sin citas: 0 %, no NaN", () => {
    expect(dayProgress({})).toEqual({ total: 0, resolved: 0, attended: 0, remaining: 0, percent: 0 });
  });

  it("atendidas, no-show y canceladas cuentan como resueltas; pendientes y confirmadas no", () => {
    expect(dayProgress({ PENDING: 1, CONFIRMED: 2, ATTENDED: 3, NO_SHOW: 1, CANCELLED: 1 })).toEqual({
      total: 8,
      resolved: 5,
      attended: 3,
      remaining: 3,
      percent: 63,
    });
  });
});
