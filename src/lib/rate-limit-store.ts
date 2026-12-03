// CONTADOR ATÓMICO de límites de intentos, sobre la tabla RateLimitBucket.
// Lo usan dos capas, por eso vive en lib/ (la capa de abajo):
//   · server/rate-limit: el límite de la IA (sus reglas están en @/domain/rate-limit).
//   · lib/auth: el límite de Better Auth (login, registro, recuperar contraseña).
import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { retryAfterSeconds, windowStart } from "@/domain/rate-limit";
import { prisma } from "@/lib/prisma";

// Suma 1 a cada contador y devuelve el total NUEVO, todo en UNA sentencia:
//
//   INSERT ... ON CONFLICT (key, windowStart) DO UPDATE SET count = count + 1 RETURNING count
//
// ¿Por qué no "leer el contador, comparar y luego sumar"? Es el mismo TOCTOU de siempre: diez
// peticiones simultáneas leerían todas "29", todas pasarían, y el límite de 30 dejaría pasar 39.
// Con el upsert, Postgres bloquea la fila mientras suma: cada petición ve SU número (30, 31, 32...).
//
// Es SQL a mano porque Prisma no garantiza un upsert atómico con clave compuesta. $queryRaw con
// plantilla (`...${valor}`) envía los valores como PARÁMETROS, nunca concatenados: sin inyección SQL.
export async function incrementBuckets(buckets: ReadonlyArray<{ key: string; windowStart: Date }>) {
  const rows = Prisma.join(buckets.map((b) => Prisma.sql`(${b.key}, ${b.windowStart}, 1)`));
  return prisma.$queryRaw<Array<{ key: string; count: number }>>`
    INSERT INTO "RateLimitBucket" ("key", "windowStart", "count")
    VALUES ${rows}
    ON CONFLICT ("key", "windowStart") DO UPDATE SET "count" = "RateLimitBucket"."count" + 1
    RETURNING "key", "count"`;
}

// ---- LÍMITE DE INTENTOS DE BETTER AUTH (login, registro, recuperar contraseña) ----
// Better Auth trae su propio limitador, pero por defecto cuenta EN MEMORIA: en Vercel cada
// instancia (y cada arranque en frío) empieza de cero, así que "3 intentos por minuto" se volvía
// "3 por minuto POR INSTANCIA". Aquí le damos el mismo contador atómico de la BD que usa la IA:
// todas las instancias suman en la misma fila.
//
// Better Auth decide la clave ("<ip>|/request-password-reset") y la regla (ventana en SEGUNDOS y
// máximo); nosotros solo contamos. Igual que arriba, los intentos rechazados también suman.
export async function consumeAuthRateLimit(key: string, rule: { window: number; max: number }, now = new Date()) {
  const windowMs = rule.window * 1000;
  const bucket = { key: `auth:${key}`, windowStart: windowStart(now, windowMs) };
  const [row] = await incrementBuckets([bucket]);
  const allowed = (row?.count ?? 0) <= rule.max;
  return { allowed, retryAfter: allowed ? null : retryAfterSeconds(now, windowMs) };
}
