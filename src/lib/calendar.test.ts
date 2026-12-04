import { describe, expect, it } from "vitest";
import { addDays, addMonths, isOutOfRange, monthGrid, parseISODate, toISODate } from "./calendar";

describe("parseISODate / toISODate", () => {
  it("ida y vuelta", () => {
    expect(parseISODate("2026-12-04")).toEqual({ year: 2026, month: 11, day: 4 });
    expect(toISODate({ year: 2026, month: 11, day: 4 })).toBe("2026-12-04");
  });

  it.each(["", "hola", "2026-2-4", "2026-02-31", "2026-13-01", undefined, null])("«%s» no es una fecha", (value) => {
    expect(parseISODate(value)).toBeNull();
  });

  it("acepta el 29 de febrero solo en años bisiestos", () => {
    expect(parseISODate("2028-02-29")).not.toBeNull();
    expect(parseISODate("2026-02-29")).toBeNull();
  });
});

describe("addDays / addMonths", () => {
  it("cruza meses y años", () => {
    expect(addDays({ year: 2026, month: 11, day: 31 }, 1)).toEqual({ year: 2027, month: 0, day: 1 });
    expect(addDays({ year: 2026, month: 0, day: 1 }, -1)).toEqual({ year: 2025, month: 11, day: 31 });
  });

  it("31 de enero + 1 mes = fin de febrero (no se desborda a marzo)", () => {
    expect(addMonths({ year: 2026, month: 0, day: 31 }, 1)).toEqual({ year: 2026, month: 1, day: 28 });
    expect(addMonths({ year: 2028, month: 0, day: 31 }, 1)).toEqual({ year: 2028, month: 1, day: 29 });
  });

  it("retrocede de enero a diciembre del año anterior", () => {
    expect(addMonths({ year: 2026, month: 0, day: 15 }, -1)).toEqual({ year: 2025, month: 11, day: 15 });
  });
});

describe("isOutOfRange", () => {
  it("respeta mínimo y máximo (incluidos)", () => {
    expect(isOutOfRange("2026-12-03", "2026-12-04")).toBe(true);
    expect(isOutOfRange("2026-12-04", "2026-12-04")).toBe(false);
    expect(isOutOfRange("2026-12-05", undefined, "2026-12-04")).toBe(true);
    expect(isOutOfRange("2026-12-04")).toBe(false);
  });
});

describe("monthGrid", () => {
  it("diciembre 2026 empieza en martes: una celda vacía antes del 1 (semana desde el lunes)", () => {
    const grid = monthGrid(2026, 11);
    expect(grid[0]).toEqual([null, 1, 2, 3, 4, 5, 6]);
    expect(grid.at(-1)).toEqual([28, 29, 30, 31, null, null, null]);
    expect(grid.every((week) => week.length === 7)).toBe(true);
  });

  it("febrero 2027 empieza en lunes y cabe en 4 semanas exactas", () => {
    const grid = monthGrid(2027, 1);
    expect(grid).toHaveLength(4);
    expect(grid[0][0]).toBe(1);
    expect(grid[3][6]).toBe(28);
  });
});
