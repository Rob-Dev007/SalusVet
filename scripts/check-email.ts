// VERIFICA LA CONFIGURACIÓN DE CORREO (Gmail por SMTP).
//
//   npx tsx scripts/check-email.ts           → diagnostica la red y se autentica: NO envía nada
//   npx tsx scripts/check-email.ts --send    → además envía un correo de prueba a GMAIL_USER
//                                              (la propia cuenta de la clínica, nunca a terceros)
//
// Nunca imprime la contraseña. Útil después de crear o cambiar la "contraseña de aplicación".
import "dotenv/config";
import net from "node:net";
import { createTransport } from "nodemailer";

const HOST = "smtp.gmail.com";

// Prueba si se puede ABRIR una conexión TCP (sin hablar SMTP todavía). Separa "la red no llega"
// de "Gmail rechaza la contraseña": son problemas distintos con soluciones distintas.
function canConnect(port: number, family: 4 | 6) {
  return new Promise<boolean>((resolve) => {
    const socket = net.connect({ host: HOST, port, family, timeout: 6000 });
    const done = (ok: boolean) => {
      socket.destroy();
      resolve(ok);
    };
    socket.once("connect", () => done(true));
    socket.once("timeout", () => done(false));
    socket.once("error", () => done(false));
  });
}

(async () => {
  const user = process.env.GMAIL_USER ?? "";
  const pass = (process.env.GMAIL_APP_PASSWORD ?? "").replace(/\s/g, ""); // Google la muestra con espacios

  if (!user || !pass) {
    console.error("✖ Faltan GMAIL_USER y/o GMAIL_APP_PASSWORD en .env");
    process.exit(1);
  }
  // Las contraseñas de aplicación de Google SIEMPRE tienen 16 letras (4 grupos de 4).
  if (pass.length !== 16) {
    console.warn(`⚠ GMAIL_APP_PASSWORD tiene ${pass.length} caracteres (sin espacios); deberían ser 16.`);
  }

  // 1) DIAGNÓSTICO DE RED: los dos puertos de Gmail, por IPv4 y por IPv6.
  console.log("Red:");
  const routes = [
    { port: 465, family: 4 as const, label: "465 (TLS) por IPv4" },
    { port: 587, family: 4 as const, label: "587 (STARTTLS) por IPv4" },
    { port: 465, family: 6 as const, label: "465 (TLS) por IPv6" },
    { port: 587, family: 6 as const, label: "587 (STARTTLS) por IPv6" },
  ];
  const results = [];
  for (const route of routes) {
    const ok = await canConnect(route.port, route.family);
    results.push({ ...route, ok });
    console.log(`  ${ok ? "✔" : "✖"} ${route.label}`);
  }

  const working = results.find((r) => r.ok && r.family === 4) ?? results.find((r) => r.ok);
  if (!working) {
    console.error("\n✖ Tu red no deja salir conexiones de correo (ni 465 ni 587).");
    console.error("  Prueba: desactivar VPN/antivirus un momento, o conectarte a los datos del celular (hotspot).");
    console.error("  Nota: esto es de TU red local. En Vercel (producción) esos puertos sí están abiertos.");
    process.exit(1);
  }

  // 2) AUTENTICACIÓN por la ruta que sí funciona.
  const transport = createTransport({
    host: HOST,
    port: working.port,
    secure: working.port === 465, // 465 = TLS desde el inicio · 587 = empieza en claro y sube a TLS (STARTTLS)
    family: working.family, // Fuerza IPv4/IPv6 según lo que respondió (no lo documenta @types, sí nodemailer)
    connectionTimeout: 10_000,
    auth: { user, pass },
  } as Parameters<typeof createTransport>[0]);

  try {
    await transport.verify();
    console.log(`\n✔ Gmail aceptó las credenciales de ${user} (puerto ${working.port}, IPv${working.family})`);
  } catch (error) {
    const { code, responseCode } = error as { code?: string; responseCode?: number };
    if (responseCode === 535 || code === "EAUTH") {
      console.error("\n✖ La red funciona, pero Gmail RECHAZÓ el usuario o la contraseña.");
      console.error("  ¿Es una contraseña de APLICACIÓN (no la normal) y tiene las 16 letras?");
    } else {
      console.error("\n✖ Error inesperado:", code ?? "", (error as Error).message.split("\n")[0]);
    }
    process.exit(1);
  }

  if (process.argv.includes("--send")) {
    await transport.sendMail({
      from: `SalusVet <${user}>`,
      to: user,
      subject: "Prueba de correo de SalusVet",
      text: "Si lees esto, la app ya puede enviar correos (por ejemplo, los de recuperar contraseña).",
    });
    console.log(`✔ Correo de prueba enviado a ${user}. Revisa la bandeja (o spam).`);
  } else {
    console.log("  (No se envió nada. Usa --send para mandar una prueba a la propia cuenta de la clínica.)");
  }
})();
