// TESTS DE LAS REGLAS DE EMAIL Y CONTRASEÑA que usan los formularios de acceso.
import { describe, expect, it } from "vitest";
import { emailError, externalName, MAX_NAME, MIN_PASSWORD, nameError, newPasswordErrors } from "./credentials";

describe("emailError", () => {
  it.each(["ana@correo.com", "  ana@correo.ec  "])("acepta «%s»", (email) => {
    expect(emailError(email)).toBeUndefined();
  });

  it.each([
    ["", "Escribe tu email"],
    ["ana@", "Revisa el email, parece incompleto"],
    ["ana@correo", "Revisa el email, parece incompleto"],
    ["ana correo@x.com", "Revisa el email, parece incompleto"],
  ])("«%s» → %s", (email, expected) => {
    expect(emailError(email)).toBe(expected);
  });
});

describe("newPasswordErrors", () => {
  const ok = "a".repeat(MIN_PASSWORD);

  it("sin errores si es larga y coincide", () => {
    expect(newPasswordErrors(ok, ok)).toEqual({});
  });

  it("dice cuántos caracteres faltan", () => {
    expect(newPasswordErrors("corta123", "corta123").password).toBe(`Faltan 2 caracteres (mínimo ${MIN_PASSWORD})`);
  });

  it("detecta la confirmación distinta o vacía", () => {
    expect(newPasswordErrors(ok, `${ok}x`).confirmPassword).toBe("Las contraseñas no coinciden");
    expect(newPasswordErrors(ok, "").confirmPassword).toBe("Repite la contraseña");
  });
});

describe("nameError", () => {
  it.each(["Ana", "  Ana Torres  ", "Dra. Laura Méndez", "a".repeat(MAX_NAME)])("acepta «%s»", (name) => {
    expect(nameError(name)).toBeUndefined();
  });

  it.each([
    ["", "Escribe tu nombre"],
    ["   ", "Escribe tu nombre"], // Solo espacios es lo mismo que vacío
    ["A", "Mínimo 2 caracteres"],
    ["a".repeat(MAX_NAME + 1), `Máximo ${MAX_NAME} caracteres`],
  ])("rechaza «%s»", (name, message) => {
    expect(nameError(name)).toBe(message);
  });
});

describe("externalName (nombre que llega de Google)", () => {
  it("un nombre normal pasa igual, sin espacios sobrantes", () => {
    expect(externalName("  Ana   Torres ", "ana@gmail.com")).toBe("Ana Torres");
  });

  it("vacío o de una letra → la parte del email antes de la @", () => {
    expect(externalName("", "ana.torres@gmail.com")).toBe("ana.torres");
    expect(externalName(undefined, "ana.torres@gmail.com")).toBe("ana.torres");
    expect(externalName("A", "ana.torres@gmail.com")).toBe("ana.torres");
  });

  it("demasiado largo → se recorta al máximo (no se rechaza: no hay dónde corregirlo)", () => {
    expect(externalName("a".repeat(MAX_NAME + 20), "x@gmail.com")).toHaveLength(MAX_NAME);
  });

  it("sin nada útil → «Usuario»", () => {
    expect(externalName("", undefined)).toBe("Usuario");
    expect(externalName(" ", "a@gmail.com")).toBe("Usuario");
  });
});
