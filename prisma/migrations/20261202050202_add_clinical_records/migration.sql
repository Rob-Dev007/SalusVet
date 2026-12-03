-- CreateTable
CREATE TABLE "ClinicalRecord" (
    "id" TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "weightKg" DECIMAL(6,2),
    "temperatureC" DECIMAL(4,1),
    "heartRate" INTEGER,
    "respiratoryRate" INTEGER,
    "anamnesis" TEXT,
    "physicalExam" TEXT,
    "internalNotes" TEXT,
    "diagnosis" TEXT NOT NULL,
    "treatment" TEXT,
    "instructions" TEXT,
    "nextCheckup" DATE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClinicalRecord_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ClinicalRecord_appointmentId_key" ON "ClinicalRecord"("appointmentId");

-- CreateIndex
CREATE INDEX "ClinicalRecord_authorId_idx" ON "ClinicalRecord"("authorId");

-- AddForeignKey
ALTER TABLE "ClinicalRecord" ADD CONSTRAINT "ClinicalRecord_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "Appointment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClinicalRecord" ADD CONSTRAINT "ClinicalRecord_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- REGLAS EN LA BD (segunda línea de defensa; la primera es Zod en el servidor).
-- Prisma no modela CHECK: viven solo aquí, y `migrate diff` no los ve como drift.
-- Los rangos son AMPLIOS a propósito (perros, gatos y vacas): atrapan errores de tipeo
-- ("385" en vez de "38.5"), no reemplazan el criterio del veterinario.
ALTER TABLE "ClinicalRecord"
  ADD CONSTRAINT "ClinicalRecord_diagnosis_not_blank" CHECK (length(btrim("diagnosis")) > 0),
  ADD CONSTRAINT "ClinicalRecord_weight_range" CHECK ("weightKg" IS NULL OR ("weightKg" > 0 AND "weightKg" <= 2000)),
  ADD CONSTRAINT "ClinicalRecord_temperature_range" CHECK ("temperatureC" IS NULL OR "temperatureC" BETWEEN 30 AND 45),
  ADD CONSTRAINT "ClinicalRecord_heart_rate_range" CHECK ("heartRate" IS NULL OR "heartRate" BETWEEN 10 AND 400),
  ADD CONSTRAINT "ClinicalRecord_respiratory_rate_range" CHECK ("respiratoryRate" IS NULL OR "respiratoryRate" BETWEEN 2 AND 200);
