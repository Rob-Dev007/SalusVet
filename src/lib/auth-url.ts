// ¿EN QUÉ DIRECCIONES VIVE LA APP? Better Auth lo necesita para dos cosas:
//   1. Armar enlaces absolutos (ej. el de "recuperar contraseña" que va en el correo).
//   2. Rechazar peticiones que vienen de OTRO sitio (protección CSRF: solo acepta los orígenes de
//      esta lista).
//
// Problema: en Vercel la misma app responde en VARIAS direcciones:
//   - producción:            salusvet.vercel.app (o el dominio propio)
//   - cada despliegue:       salusvet-abc123-equipo.vercel.app
//   - cada rama/PR:          salusvet-git-feat-x-equipo.vercel.app
// Con una sola URL fija, el login fallaría en las previews ("origen no confiable").
//
// Solución: una lista con las direcciones EXACTAS de ESTE proyecto, que Vercel entrega en variables
// de sistema. Nunca "*.vercel.app": ese comodín incluye las apps de CUALQUIER persona en Vercel, y
// una de ellas podría hacer peticiones a nuestra API con la sesión de un usuario.
//
// Función pura (recibe el entorno, no lo lee): se prueba sin tocar process.env.

type Env = Partial<Record<string, string>>;

// "https://salusvet.app/" → "salusvet.app" · "localhost:3000" → "localhost:3000"
function toHost(value: string | undefined) {
  if (!value) return null;
  try {
    return new URL(value.includes("://") ? value : `https://${value}`).host;
  } catch {
    return null; // Valor mal escrito: se ignora en vez de romper el arranque
  }
}

export function authBaseURL(env: Env) {
  const configured = toHost(env.BETTER_AUTH_URL); // Dominio propio en producción, localhost en desarrollo
  const production = toHost(env.VERCEL_PROJECT_PRODUCTION_URL);

  const allowedHosts = [
    configured,
    production,
    toHost(env.VERCEL_URL), //        La URL única de ESTE despliegue
    toHost(env.VERCEL_BRANCH_URL), // La URL estable de la rama (la que se comparte en el PR)
  ].filter((host): host is string => host !== null);

  // Para lo que no viene de una petición (ej. una tarea en segundo plano), se usa esta.
  const fallback = env.BETTER_AUTH_URL || (production ? `https://${production}` : undefined);

  return { allowedHosts: [...new Set(allowedHosts)], fallback };
}
