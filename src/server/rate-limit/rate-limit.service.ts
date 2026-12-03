// RATE LIMITING contra la BD. Las reglas y la aritmética viven en @/domain/rate-limit (puras);
// El contador atómico vive en @/lib/rate-limit-store (lo comparte con el límite de Better Auth).
import "server-only";
import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  AI_RATE_LIMITS,
  evaluateRateLimit,
  formatRetryAfter,
  type RateLimitRule,
  windowStart,
} from "@/domain/rate-limit";
import { incrementBuckets } from "@/lib/rate-limit-store";
import { RateLimitError } from "../shared/errors";

const DAY_MS = 24 * 60 * 60_000;

// Cada llamada a la IA pasa por aquí ANTES de llamar al proveedor. Lanza RateLimitError si el
// dueño (o su IP) superó algún límite.
//
// Nota: las llamadas RECHAZADAS también suman. Es a propósito: quien insiste en plena espera no
// consigue colarse en cuanto el contador baja, porque en ventana fija el contador nunca baja.
export async function enforceAiRateLimit(client: { userId: string; ip: string | null }, now = new Date()) {
  const keyFor = (rule: RateLimitRule) =>
    rule.scope === "ip" ? (client.ip ? `ai:ip:${client.ip}` : null) : `ai:${rule.scope}:${client.userId}`;

  // Sin IP conocida (en local) se omite esa regla: no metemos a "todos los desconocidos" en el
  // mismo contador, o un solo abusador bloquearía a todos.
  const checks = AI_RATE_LIMITS.flatMap((rule) => {
    const key = keyFor(rule);
    return key ? [{ rule, key, windowStart: windowStart(now, rule.windowMs) }] : [];
  });

  const counts = new Map((await incrementBuckets(checks)).map((row) => [row.key, row.count]));
  const result = evaluateRateLimit(
    checks.map(({ rule, key }) => ({ rule, count: counts.get(key) ?? 0 })),
    now,
  );

  // Limpieza: las ventanas viejas no sirven para nada. Se borra DESPUÉS de responder (after) y solo
  // de vez en cuando, para no sumar una escritura a cada mensaje del chat.
  if (Math.random() < 0.02) {
    after(() =>
      prisma.rateLimitBucket
        .deleteMany({ where: { windowStart: { lt: new Date(now.getTime() - 2 * DAY_MS) } } })
        .catch((error) => console.error("[rate-limit] cleanup failed", error)),
    );
  }

  if (!result.allowed) {
    throw new RateLimitError(
      `Has usado mucho el asistente en poco tiempo. Puedes volver a intentarlo ${formatRetryAfter(
        result.retryAfterSeconds,
      )} o responder ahora el cuestionario guiado.`,
      result.retryAfterSeconds,
    );
  }
}

