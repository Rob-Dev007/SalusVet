import "server-only";
import { createTransport, type Transporter } from "nodemailer";

// ENVÍO DE CORREOS. UNA sola función, sendEmail(), y el resto de la app no sabe CÓMO se envía.
// Hoy: Gmail de la clínica por SMTP (no hace falta dominio). Mañana, con dominio propio, se cambia
// a Resend (u otro) tocando SOLO este archivo: quien llama a sendEmail() no se entera.
//
// Configuración (en .env, nunca en el código):
//   GMAIL_USER          salusvet164@gmail.com
//   GMAIL_APP_PASSWORD  "contraseña de aplicación" de 16 letras (NO la contraseña normal de Gmail).
//                       Se crea en la cuenta de Google con la verificación en 2 pasos activada.

export type Email = { to: string; subject: string; html: string; text: string };

// El transporte se crea UNA vez y se reutiliza (abrir una conexión SMTP por correo es lento).
// Variable de módulo + función: se crea recién cuando hace falta, no al importar el archivo.
let transporter: Transporter | null = null;

function getTransporter() {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) return null;
  transporter ??= createTransport({
    service: "gmail", // Gmail por SMTP con TLS (smtp.gmail.com:465)
    auth: { user, pass: pass.replace(/\s/g, "") }, // Google la muestra con espacios: "abcd efgh ..."
  });
  return transporter;
}

export async function sendEmail(email: Email) {
  const transport = getTransporter();

  if (!transport) {
    // Sin configuración: en DESARROLLO mostramos el correo en la consola del servidor, para poder
    // probar el flujo completo sin enviar nada. En PRODUCCIÓN es un error: un correo de recuperación
    // que "se pierde" en silencio dejaría al usuario esperando algo que nunca llega.
    if (process.env.NODE_ENV === "production") {
      throw new Error("Correo no configurado: faltan GMAIL_USER y/o GMAIL_APP_PASSWORD");
    }
    console.info(`\n📧 [correo de desarrollo, NO enviado]\n   Para:   ${email.to}\n   Asunto: ${email.subject}\n\n${email.text}\n`);
    return;
  }

  await transport.sendMail({
    // "Nombre <correo>": el destinatario ve "SalusVet" en su bandeja, no una dirección suelta.
    from: `SalusVet <${process.env.GMAIL_USER}>`,
    to: email.to,
    subject: email.subject,
    html: email.html,
    // Versión en texto plano: la leen los clientes que no muestran HTML, y los filtros de spam
    // desconfían de los correos que SOLO traen HTML.
    text: email.text,
  });
}
