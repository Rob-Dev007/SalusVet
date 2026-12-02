// REGLAS DE EMAIL Y CONTRASEÑA para validar EN EL NAVEGADOR (registro, inicio de sesión, recuperar
// y restablecer contraseña). Antes vivían dentro de auth-form.tsx; ahora las usan tres formularios,
// así que van aquí: una sola definición de "contraseña válida".
//
// Es solo COMODIDAD (avisar al instante). La validación que PROTEGE está en el servidor (Better Auth),
// porque esta se puede saltar enviando la petición a mano. Por eso las reglas son las MISMAS que las
// del servidor: no prometemos algo que el servidor después rechace.

export const MIN_PASSWORD = 10; // Igual que minPasswordLength en lib/auth.ts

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
  else if (password.length < MIN_PASSWORD) errors.password = `Faltan ${MIN_PASSWORD - password.length} caracteres (mínimo ${MIN_PASSWORD})`;

  if (!confirmPassword) errors.confirmPassword = "Repite la contraseña";
  else if (confirmPassword !== password) errors.confirmPassword = "Las contraseñas no coinciden";
  return errors;
}
