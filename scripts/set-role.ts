// ASIGNAR ROL A UN USUARIO (vet o admin) en cualquier entorno, también en producción.
//
//   npx tsx scripts/set-role.ts dra.mendez@salusvet.ec VET
//
// Flujo para el personal real:
//   1. La persona se registra en la app como cualquiera (queda como OWNER).
//   2. Alguien con acceso a la BD ejecuta este script con su email y el rol.
//
// ¿Por qué un script y no un botón en la app? Porque ascender a alguien a VET o ADMIN es la
// operación MÁS sensible del sistema: si existiera un botón, una cuenta robada o un bug podrían
// usarlo. Un script exige acceso directo a la BD (las credenciales de .env), que solo tiene quien
// administra la clínica. Es la misma razón por la que el registro ignora el campo "role".
import "dotenv/config";
import { z } from "zod";
import { Role } from "../src/generated/prisma/enums";
import { prisma } from "../src/lib/prisma";

// Validamos los argumentos igual que un formulario: lo que llega de afuera (aquí, la terminal)
// no es de confiar, aunque lo escriba uno mismo. Un typo como "vet" o "ADMN" se rechaza.
const ArgsSchema = z.tuple([
  z.email({ error: "El primer argumento debe ser un email" }).transform((email) => email.toLowerCase()),
  z.enum(Role, { error: `El rol debe ser uno de: ${Object.values(Role).join(", ")}` }),
]);

async function main() {
  const args = process.argv.slice(2);
  // Primero, la CANTIDAD de argumentos (el mensaje de Zod para tuplas cortas sale en inglés).
  const parsed =
    args.length === 2
      ? ArgsSchema.safeParse(args)
      : { success: false as const, error: { issues: [{ message: "Faltan argumentos: email y rol" }] } };
  if (!parsed.success) {
    console.error("Uso: npx tsx scripts/set-role.ts <email> <OWNER|VET|ADMIN>");
    for (const issue of parsed.error.issues) console.error(`  · ${issue.message}`);
    process.exitCode = 1;
    return;
  }
  const [email, role] = parsed.data;

  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, name: true, role: true } });
  if (!user) {
    // No lo creamos: la persona debe registrarse ella misma, con SU contraseña. Así nadie más
    // conoce su clave, ni siquiera quien ejecuta este script.
    console.error(`No existe un usuario con el email ${email}. Primero debe registrarse en la app.`);
    process.exitCode = 1;
    return;
  }
  if (user.role === role) {
    console.log(`${user.name} (${email}) ya es ${role}. No hay nada que cambiar.`);
    return;
  }

  await prisma.user.update({ where: { id: user.id }, data: { role } });
  // Efecto INMEDIATO: la sesión se valida contra la BD en cada petición (cookieCache desactivado
  // en lib/auth.ts), así que en su próximo clic ya ve el menú de su nuevo rol.
  console.log(`✔ ${user.name} (${email}): ${user.role} → ${role}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
