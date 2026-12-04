-- FICHA CLÍNICA: diagnóstico presuntivo + definitivo, y dos sistemas más en la consulta.
--
-- Migración SOLO ADITIVA (no renombra ni borra columnas): mientras Vercel publica la versión nueva,
-- la anterior sigue sirviendo y escribe "diagnosis" como siempre, así que nada se rompe.

-- 1) Nuevas columnas (todas opcionales: las fichas existentes quedan en NULL).
ALTER TABLE "ClinicalRecord"
  ADD COLUMN "presumptiveDiagnosis" TEXT,
  ADD COLUMN "musculoskeletalSystem" TEXT,
  ADD COLUMN "nervousSystem" TEXT;

-- 2) "diagnosis" pasa a ser el diagnóstico DEFINITIVO (en Prisma: definitiveDiagnosis @map("diagnosis")).
--    Deja de ser obligatorio: a veces solo hay un presuntivo hasta tener resultados.
ALTER TABLE "ClinicalRecord" ALTER COLUMN "diagnosis" DROP NOT NULL;

-- 3) La regla cambia de "diagnóstico no vacío" a "AL MENOS UN diagnóstico no vacío".
--    (Las fichas existentes la cumplen: todas tienen "diagnosis".)
ALTER TABLE "ClinicalRecord" DROP CONSTRAINT "ClinicalRecord_diagnosis_not_blank";
ALTER TABLE "ClinicalRecord"
  ADD CONSTRAINT "ClinicalRecord_some_diagnosis" CHECK (
    length(btrim(coalesce("presumptiveDiagnosis", ''))) > 0
    OR length(btrim(coalesce("diagnosis", ''))) > 0
  );
