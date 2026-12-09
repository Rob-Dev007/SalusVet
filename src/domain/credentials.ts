// REGLAS DE NOMBRE, EMAIL Y CONTRASEÑA para validar EN EL NAVEGADOR (registro, inicio de sesión,
// recuperar y restablecer contraseña, "Mi cuenta"). Antes vivían dentro de auth-form.tsx; ahora las usan tres formularios,
// así que van aquí: una sola definición de "contraseña válida".
//
// Es solo COMODIDAD (avisar al instante). La validación que PROTEGE está en el servidor (Better Auth),
// porque esta se puede saltar enviando la petición a mano. Por eso las reglas son las MISMAS que las
// del servidor: no prometemos algo que el servidor después rechace.

export const MIN_PASSWORD = 10; // Igual que minPasswordLength en lib/auth.ts

export const MIN_NAME = 2;
export const MAX_NAME = 80; // Cabe de sobra un nombre y dos apellidos; evita "nombres" de 10.000 letras

// NOMBRE (registro y "Mi cuenta"). Esta regla SÍ la aplica también el servidor: Better Auth no valida
// el nombre, así que lib/auth.ts la llama en un hook antes de crear o actualizar un usuario.
export function nameError(name: string) {
  const trimmed = name.trim();
  if (!trimmed) return "Escribe tu nombre";
  if (trimmed.length < MIN_NAME) return `Mínimo ${MIN_NAME} caracteres`;
  if (trimmed.length > MAX_NAME) return `Máximo ${MAX_NAME} caracteres`;
  return undefined;
}

export function emailError(email: string) {
  if (!email.trim()) return "Escribe tu email";
  // Regex SENCILLA a propósito: "algo@algo.algo". Las regex "perfectas" de email son enormes y
  // aun así fallan; la prueba real de que un email existe es enviarle un correo.
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "Revisa el email, parece incompleto";
  return undefined;
}

// Contraseña NUEVA (registro o restablecer): largo mínimo + confirmación.
// CONFIRMAR es una ayuda contra TYPOS (en un campo de puntos no ves lo que escribes), no una regla
// de seguridad: por eso se comprueba solo en el navegador y "confirmPassword" nunca se envía.
export function newPasswordErrors(password: string, confirmPassword: string) {
  const errors: { password?: string; confirmPassword?: string } = {};
  if (!password) errors.password = "Escribe una contraseña";
  else if (password.length < MIN_PASSWORD)
    errors.password = `Faltan ${MIN_PASSWORD - password.length} caracteres (mínimo ${MIN_PASSWORD})`;

  if (!confirmPassword) errors.confirmPassword = "Repite la contraseña";
  else if (confirmPassword !== password) errors.confirmPassword = "Las contraseñas no coinciden";
  return errors;
}

// NOMBRE QUE LLEGA DE GOOGLE (u otro proveedor). Aquí no hay formulario donde corregirlo: si
// rechazáramos un nombre vacío o larguísimo, la persona no podría entrar. Así que lo ARREGLAMOS:
// sin espacios sobrantes, recortado al máximo y, si viene vacío, la parte del email antes de la @.
// Luego puede cambiarlo en "Mi cuenta".
export function externalName(name: string | undefined, email: string | undefined) {
  const trimmed = (name ?? "").trim().replace(/\s+/g, " ");
  const fallback = (email ?? "").split("@")[0].trim();
  const chosen = nameError(trimmed) === undefined || trimmed.length > MAX_NAME ? trimmed : fallback;
  const result = chosen.slice(0, MAX_NAME).trim();
  return result.length >= MIN_NAME ? result : "Usuario";
}
