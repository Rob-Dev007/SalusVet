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
    // 10 s y no los 2 MINUTOS que espera nodemailer por defecto: si la red bloquea el puerto (pasa con
    // algunos proveedores de internet), mejor enterarse rápido. Gmail responde en menos de 1 s.
    connectionTimeout: 10_000,
  });
  return transporter;
}

const isProduction = () => process.env.NODE_ENV === "production";

// Muestra el correo en la consola del servidor (solo desarrollo): así se prueba el flujo completo
// —por ejemplo, copiar el enlace de recuperación— sin depender de que el envío funcione.
function printToConsole(email: Email, reason: string) {
  console.info(`\n📧 [correo de desarrollo, ${reason}]\n   Para:   ${email.to}\n   Asunto: ${email.subject}\n\n${email.text}\n`);
}

export async function sendEmail(email: Email) {
  const transport = getTransporter();

  if (!transport) {
    // Sin configuración: en DESARROLLO mostramos el correo en la consola. En PRODUCCIÓN es un error:
    // un correo de recuperación que "se pierde" en silencio dejaría al usuario esperando algo que
    // nunca llega.
    if (isProduction()) throw new Error("Correo no configurado: faltan GMAIL_USER y/o GMAIL_APP_PASSWORD");
    printToConsole(email, "NO enviado: falta GMAIL_USER / GMAIL_APP_PASSWORD");
    return;
  }

  try {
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
  } catch (error) {
    // En PRODUCCIÓN el error sigue su camino (quien llama lo registra). En DESARROLLO, si Gmail no
    // responde —por ejemplo, porque el proveedor de internet bloquea el puerto 465—, avisamos y
    // mostramos el correo en la consola para que el flujo se pueda seguir probando desde casa.
    if (isProduction()) throw error;
    const code = (error as { code?: string }).code ?? "error";
    console.warn(`⚠ No se pudo enviar por Gmail (${code}). Prueba la red con: npx tsx scripts/check-email.ts`);
    printToConsole(email, `NO enviado: falló Gmail (${code})`);
  }
}
