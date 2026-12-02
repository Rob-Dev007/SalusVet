// PLANTILLAS DE CORREO, como funciones PURAS: datos → { subject, html, text }. Sin envío ni "server-only":
// así se testean sin servidor (ver email-templates.test.ts).
//
// HTML de correo ≠ HTML de página web: Gmail, Outlook y compañía ignoran <style>, clases y la mayoría
// del CSS moderno. Por eso todo va con estilos EN LÍNEA (style="...") y un diseño simple de una columna.

const BRAND = "#015187"; // Azul oficial de SalusVet

// Escapar lo que escribió un USUARIO antes de meterlo en HTML. Si alguien se registra con el nombre
// "<img src=x onerror=...>", sin esto ese texto se interpretaría como HTML dentro del correo.
export function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function resetPasswordEmail({ name, url, minutes }: { name: string; url: string; minutes: number }) {
  // "Dra. Laura Méndez" → "Dra. Laura" (el título va pegado al nombre, no lo reemplaza).
  const [first = "", second] = name.trim().split(/\s+/);
  const firstName = (/^dra?\.?$/i.test(first) && second ? `${first} ${second}` : first) || "hola";
  const safeName = escapeHtml(firstName);
  const safeUrl = escapeHtml(url);

  const subject = "Restablece tu contraseña de SalusVet";

  const text = [
    `Hola ${firstName},`,
    "",
    "Recibimos una solicitud para restablecer la contraseña de tu cuenta en SalusVet.",
    `Abre este enlace para elegir una nueva (vence en ${minutes} minutos y solo sirve una vez):`,
    "",
    url,
    "",
    "Si no fuiste tú, ignora este correo: tu contraseña no cambia.",
    "",
    "— SalusVet · Atención y diagnóstico veterinario · Loja, Ecuador",
  ].join("\n");

  const html = `<!doctype html>
<html lang="es">
  <body style="margin:0;padding:0;background:#f4f8fc;font-family:Arial,Helvetica,sans-serif;color:#0f2236;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f8fc;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #d6e0eb;">
            <tr>
              <td style="background:${BRAND};padding:24px 32px;color:#ffffff;font-family:Georgia,serif;font-size:26px;">SalusVet</td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <p style="margin:0 0 16px;font-size:18px;font-weight:bold;">Hola ${safeName},</p>
                <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#475a6f;">
                  Recibimos una solicitud para restablecer la contraseña de tu cuenta. Pulsa el botón para elegir una nueva.
                </p>
                <table role="presentation" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="border-radius:10px;background:${BRAND};">
                      <a href="${safeUrl}" style="display:inline-block;padding:14px 28px;color:#ffffff;font-size:15px;font-weight:bold;text-decoration:none;">Elegir nueva contraseña</a>
                    </td>
                  </tr>
                </table>
                <p style="margin:24px 0 0;font-size:13px;line-height:1.6;color:#475a6f;">
                  El enlace vence en <strong>${minutes} minutos</strong> y solo sirve una vez.<br />
                  Si no fuiste tú, ignora este correo: tu contraseña no cambia.
                </p>
                <p style="margin:24px 0 0;font-size:12px;line-height:1.6;color:#475a6f;word-break:break-all;">
                  ¿El botón no funciona? Copia este enlace en tu navegador:<br />
                  <a href="${safeUrl}" style="color:${BRAND};">${safeUrl}</a>
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 32px;background:#f4f8fc;font-size:12px;color:#475a6f;">
                SalusVet · Atención y diagnóstico veterinario · Loja, Ecuador
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, html, text };
}
