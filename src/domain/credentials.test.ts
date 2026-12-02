// TESTS DE LAS REGLAS DE EMAIL Y CONTRASEÑA que usan los formularios de acceso.
import { describe, expect, it } from "vitest";
import { emailError, MIN_PASSWORD, newPasswordErrors } from "./credentials";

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
