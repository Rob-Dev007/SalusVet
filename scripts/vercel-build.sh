#!/usr/bin/env bash
# BUILD EN VERCEL. Lo ejecuta Vercel en cada despliegue (ver vercel.json → buildCommand).
#
# Problema: el código nuevo puede necesitar tablas o columnas nuevas (ej. RateLimitBucket). Si
# despliegas el código sin aplicar la migración, la app se cae en cuanto toca esa tabla.
#
# Solución: aplicar las migraciones pendientes ANTES de compilar, pero SOLO en producción.
set -euo pipefail
# -e: si un comando falla, el script se detiene (y el despliegue también).
# -u: usar una variable no definida es un error (evita typos silenciosos).
# -o pipefail: en "a | b", si falla "a" también cuenta como fallo.

if [ "${VERCEL_ENV:-}" = "production" ]; then
  # `migrate deploy` (no `migrate dev`): aplica las migraciones que ya existen en
  # prisma/migrations y que la BD todavía no tiene. NUNCA crea migraciones nuevas ni borra datos
  # para "resolver" diferencias: es el comando pensado para servidores.
  #
  # Si una migración falla, `set -e` corta aquí → el build falla → Vercel NO publica la versión
  # nueva y sigue sirviendo la anterior. Mejor un despliegue fallido que una app rota.
  echo "▶ Producción: aplicando migraciones pendientes…"
  npx prisma migrate deploy
else
  # Previews (una por PR) y builds locales: NO tocan la BD de producción. Una preview es código
  # que todavía no se revisó ni se fusionó; dejarla migrar producción sería saltarse el PR.
  echo "▶ Entorno '${VERCEL_ENV:-local}': se omiten las migraciones."
fi

echo "▶ Compilando Next.js…"
npm run build
