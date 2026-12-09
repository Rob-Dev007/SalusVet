// CREDENCIALES DE GOOGLE para "Continuar con Google".
//
// Se crean en Google Cloud Console (APIs y servicios → Credenciales → ID de cliente de OAuth) y van
// en variables de entorno, NUNCA en el código: el secreto permite hacerse pasar por la app ante Google.
//
// Si faltan, Google queda APAGADO: el servidor no registra el proveedor y la interfaz no muestra el
// botón. Así la app sigue funcionando (con email y contraseña) en un entorno sin configurar.
export function googleCredentials(env: Partial<Record<string, string>> = process.env) {
  const clientId = env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = env.GOOGLE_CLIENT_SECRET?.trim();
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}
