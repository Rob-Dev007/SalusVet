import "server-only";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { after } from "next/server";
import { externalName, nameError } from "@/domain/credentials";
import { authBaseURL } from "@/lib/auth-url";
import { googleCredentials } from "@/lib/google-auth";
import { sendEmail } from "@/lib/email";
import { resetPasswordEmail } from "@/lib/email-templates";
import { prisma } from "@/lib/prisma";
import { consumeAuthRateLimit } from "@/lib/rate-limit-store";

const RESET_TOKEN_MINUTES = 30;
const google = googleCredentials(); // null si faltan las variables: Google queda apagado

// Configuración CENTRAL de autenticación (lado servidor).
export const auth = betterAuth({
  // Direcciones donde vive la app (producción, previews de Vercel, localhost). Ver auth-url.ts.
  baseURL: authBaseURL(process.env),

  // Better Auth lee y escribe User, Session, Account y Verification a través de Prisma:
  // una sola tabla de usuarios, la nuestra, con sus FK hacia Pet y Appointment.
  database: prismaAdapter(prisma, { provider: "postgresql" }),

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10, // NIST recomienda longitud por encima de reglas de "símbolos raros"
    autoSignIn: true, //      Tras registrarse, queda con sesión iniciada

    // ---- RECUPERAR CONTRASEÑA ----
    // Better Auth genera un token de UN SOLO USO, lo guarda en la tabla Verification y nos pasa la
    // URL. Si el email no existe, responde EXACTAMENTE igual (y hasta simula el trabajo): nadie puede
    // averiguar qué correos están registrados probando en este formulario.
    resetPasswordTokenExpiresIn: RESET_TOKEN_MINUTES * 60, // En segundos. 30 min: tiempo de sobra para abrir el correo
    // Al cambiar la contraseña se cierran TODAS las sesiones: si alguien robó la cuenta, queda fuera.
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      // after(): el correo se envía DESPUÉS de responder. Dos razones:
      //   1. Si se enviara antes, un email EXISTENTE tardaría más en responder (el viaje a Gmail) que
      //      uno inexistente, y esa diferencia de tiempo revelaría quién está registrado.
      //   2. Si Gmail falla, la respuesta al usuario no se rompe; el error queda en los logs.
      // En Vercel, after() mantiene viva la función hasta que termina el envío.
      after(async () => {
        try {
          await sendEmail({ to: user.email, ...resetPasswordEmail({ name: user.name, url, minutes: RESET_TOKEN_MINUTES }) });
        } catch (error) {
          console.error("No se pudo enviar el correo de recuperación:", error);
        }
      });
    },
  },

  // ---- CONTINUAR CON GOOGLE ----
  // Google confirma quién es la persona y nos da su email (ya verificado) y su nombre. Si es la
  // primera vez, Better Auth crea el usuario (rol OWNER, el valor por defecto: el rol nunca llega del
  // proveedor). La URL de retorno que hay que registrar en Google es <dominio>/api/auth/callback/google.
  //
  // ¿Y si ya existe una cuenta con contraseña y ese mismo email? Better Auth solo las une si el email
  // de esa cuenta está VERIFICADO. Las nuestras no lo están (no verificamos el correo al registrarse),
  // así que NO se unen y el login con Google se rechaza ("account_not_linked"). Es a propósito: si no,
  // alguien podría registrarse con el email de otra persona y quedarse con su cuenta cuando esta
  // entrara con Google. A esa persona le pedimos entrar con su contraseña (ver google-button.tsx).
  socialProviders: google
    ? { google: { ...google, prompt: "select_account" } } // Deja elegir cuenta si hay varias abiertas
    : {},

  session: {
    expiresIn: 60 * 60 * 24 * 7, // La sesión dura 7 días...
    updateAge: 60 * 60 * 24, //     ...y se renueva sola una vez al día si el usuario sigue activo
    // cookieCache queda DESACTIVADO (es el valor por defecto) a propósito: cada petición valida la
    // sesión contra la BD. Cuesta una consulta, pero revocar una sesión tiene efecto INMEDIATO.
  },

  user: {
    additionalFields: {
      role: {
        type: ["OWNER", "VET", "ADMIN"], // Mismos valores que el enum Role de Prisma
        defaultValue: "OWNER",
        // input: false → el registro IGNORA un "role" enviado por el cliente.
        // Sin esto, cualquiera podría registrarse con role: "ADMIN" (mass assignment).
        input: false,
      },
    },
  },

  // VALIDAR EL NOMBRE EN EL SERVIDOR. Better Auth acepta cualquier "name" (vacío, solo espacios o de
  // miles de caracteres) en el registro y en /update-user. Los formularios ya lo validan, pero
  // cualquiera puede llamar a esos endpoints a mano. Estos hooks corren justo antes de escribir en la
  // BD, vengan de donde vengan los datos: es la regla que PROTEGE (la del navegador es comodidad).
  databaseHooks: {
    user: {
      // Desde un FORMULARIO nuestro (registro, "Mi cuenta") un nombre inválido se RECHAZA: la persona
      // lo corrige ahí mismo. Desde Google no hay formulario: se ARREGLA (externalName) para no
      // dejarla fuera. context.path dice qué endpoint está creando o actualizando el usuario.
      create: {
        before: async (user, context) => ({
          data: {
            ...user,
            name: context?.path === "/sign-up/email" ? checkedName(user.name) : externalName(user.name, user.email),
          },
        }),
      },
      update: {
        // En un update solo llegan los campos que cambian: si no cambia el nombre, no hay nada que revisar.
        before: async (user, context) => {
          if (typeof user.name !== "string") return;
          const name = context?.path === "/update-user" ? checkedName(user.name) : externalName(user.name, user.email);
          return { data: { ...user, name } };
        },
      },
    },
  },

  // LÍMITE DE INTENTOS, guardado en la BD (ver consumeAuthRateLimit): así vale para TODAS las
  // instancias de Vercel, no para cada una por separado. Activo solo en producción (lo normal en
  // Better Auth): en desarrollo uno se equivoca de contraseña seguido y no queremos bloquearnos.
  // Reglas que ya trae Better Auth: login y registro 3 cada 10 s; recuperar contraseña 3 por minuto;
  // el resto, 100 cada 10 s.
  rateLimit: {
    customStorage: { consume: (key, rule) => consumeAuthRateLimit(key, rule) },
    customRules: {
      // El navegador pregunta por la sesión en cada navegación: limitarla no protege nada y
      // sumaría una escritura en la BD a cada página. (Leer la sesión no revela ni cambia datos.)
      "/get-session": false,
      // Cambiar la contraseña pide la ACTUAL: sin un límite propio, alguien con la sesión abierta en
      // un equipo ajeno podría probar contraseñas a 100 por cada 10 s (la regla general).
      "/change-password": { window: 60, max: 5 },
    },
  },

  telemetry: { enabled: false }, // No enviamos métricas de uso a terceros

  // nextCookies() permite que las llamadas a auth.api.* desde Server Actions escriban cookies.
  // Debe ser el ÚLTIMO plugin de la lista.
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;

// Nombre válido → el mismo, sin espacios sobrantes. Inválido → error 400 con el mensaje de la regla
// (el mismo texto que muestra el formulario).
function checkedName(name: string) {
  const error = nameError(name);
  if (error) throw new APIError("BAD_REQUEST", { message: error });
  return name.trim();
}
