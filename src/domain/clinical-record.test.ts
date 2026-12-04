// TESTS DE LAS REGLAS DE LA FICHA CLÍNICA: quién puede crearla, editarla o solo leerla.
import { describe, expect, it } from "vitest";
import type { AppointmentStatus } from "@/generated/prisma/enums";
import { hasSomeDiagnosis, recordAccess } from "./clinical-record";

const VET = "vet-asignado";
const OTHER_VET = "otro-vet";
const appointment = (status: AppointmentStatus, recordAuthorId: string | null = null) => ({
  status,
  vetId: VET,
  recordAuthorId,
});

describe("recordAccess sin ficha", () => {
  it("el vet asignado la crea cuando la cita fue atendida", () => {
    expect(recordAccess(appointment("ATTENDED"), VET)).toEqual({ mode: "create" });
  });

  it.each(["PENDING", "CONFIRMED", "CANCELLED", "NO_SHOW"] as const)("no se crea si la cita está %s", (status) => {
    expect(recordAccess(appointment(status), VET).mode).toBe("denied");
  });

  it("otro vet no puede crear la ficha de una cita ajena", () => {
    expect(recordAccess(appointment("ATTENDED"), OTHER_VET).mode).toBe("denied");
  });

  it("una cita sin vet asignado no admite ficha", () => {
    expect(recordAccess({ status: "ATTENDED", vetId: null, recordAuthorId: null }, VET).mode).toBe("denied");
  });
});

describe("recordAccess con ficha", () => {
  it("el autor la edita", () => {
    expect(recordAccess(appointment("ATTENDED", VET), VET)).toEqual({ mode: "edit" });
  });

  it("otro vet solo la lee: no cambia lo que firmó un colega", () => {
    expect(recordAccess(appointment("ATTENDED", VET), OTHER_VET)).toEqual({ mode: "read" });
  });
});

describe("hasSomeDiagnosis", () => {
  it("basta con uno de los dos", () => {
    expect(hasSomeDiagnosis("Probable gastroenteritis", undefined)).toBe(true);
    expect(hasSomeDiagnosis(undefined, "Parvovirosis (test positivo)")).toBe(true);
    expect(hasSomeDiagnosis("Probable gastroenteritis", "Parvovirosis")).toBe(true);
  });

  it.each([
    [undefined, undefined],
    ["", ""],
    ["   ", undefined], // Solo espacios no cuenta como diagnóstico
    [null, 42], //       Lo que no es texto, tampoco
  ])("sin diagnóstico: (%j, %j) → false", (presumptive, definitive) => {
    expect(hasSomeDiagnosis(presumptive, definitive)).toBe(false);
  });
});
