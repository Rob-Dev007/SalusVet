// TESTS DE LAS PLANTILLAS DE CORREO: lo que escribe un usuario no puede convertirse en HTML.
import { describe, expect, it } from "vitest";
import { escapeHtml, resetPasswordEmail } from "./email-templates";

describe("escapeHtml", () => {
  it("neutraliza los caracteres que abren HTML", () => {
    expect(escapeHtml(`<img src=x onerror="alert('x')">&`)).toBe("&lt;img src=x onerror=&quot;alert(&#39;x&#39;)&quot;&gt;&amp;");
  });
});

describe("resetPasswordEmail", () => {
  const url = "https://salusvet.app/api/auth/reset-password/abc123?callbackURL=%2Freset-password";

  it("saluda por el primer nombre e incluye el enlace en HTML y en texto", () => {
    const email = resetPasswordEmail({ name: "Ana María Torres", url, minutes: 30 });
    expect(email.text).toContain("Hola Ana,");
    expect(email.text).toContain(url);
    expect(email.html).toContain("Hola Ana,");
    expect(email.html).toContain("30 minutos");
  });

  it("conserva el título junto al nombre (Dra. Laura, no solo «Dra.»)", () => {
    expect(resetPasswordEmail({ name: "Dra. Laura Méndez", url, minutes: 30 }).text).toContain("Hola Dra. Laura,");
  });

  it("un nombre malicioso llega escapado al HTML", () => {
    const email = resetPasswordEmail({ name: "<script>robar()</script>", url, minutes: 30 });
    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("&lt;script&gt;");
  });

  it("el & de la URL se escapa dentro del atributo href", () => {
    const email = resetPasswordEmail({ name: "Ana", url: "https://x.test/r?a=1&b=2", minutes: 30 });
    expect(email.html).toContain('href="https://x.test/r?a=1&amp;b=2"');
  });
});
