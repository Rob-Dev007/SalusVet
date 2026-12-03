import "server-only";
import { z } from "zod";

// PIEZAS DE VALIDACIÓN para campos de formulario, compartidas por varios schemas (mascotas, fichas
// clínicas...). Un formulario HTML siempre envía TEXTO: estas piezas lo convierten al tipo real.

// Un <input> vacío llega como "" (no como undefined). Para un campo opcional,
// "" significa "no lo llenó": lo normalizamos a undefined ANTES de validar.
export const blankToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

export const optionalText = (max: number) =>
  z.preprocess(blankToUndefined, z.string().trim().max(max, { error: `Máximo ${max} caracteres` }).optional());

// En Ecuador el decimal se escribe con COMA ("12,5"). Number("12,5") da NaN y el usuario veía
// "Debe ser un número" por escribir como siempre escribe. Aceptamos ambas: coma → punto.
const commaToDot = (value: unknown) => {
  const blank = blankToUndefined(value);
  return typeof blank === "string" ? blank.trim().replace(",", ".") : blank;
};

// Número decimal opcional dentro de un rango. `unit` aparece en el mensaje ("Entre 30 y 45 °C").
export const optionalDecimal = ({ min, max, unit, positive = false }: { min?: number; max: number; unit: string; positive?: boolean }) => {
  let schema = z.coerce.number({ error: "Debe ser un número" });
  if (positive) schema = schema.positive({ error: "Debe ser mayor que 0" });
  if (min !== undefined) schema = schema.min(min, { error: `Entre ${min} y ${max} ${unit}` });
  schema = schema.max(max, { error: min !== undefined ? `Entre ${min} y ${max} ${unit}` : `Máximo ${max} ${unit}` });
  return z.preprocess(commaToDot, schema.optional());
};

// Entero opcional dentro de un rango (frecuencia cardíaca, respiratoria...).
export const optionalInt = ({ min, max, unit }: { min: number; max: number; unit: string }) =>
  z.preprocess(
    // También coma → punto: "90,5" es un número (no entero). Sin esto el mensaje era "Debe ser un
    // número", que confunde; así llega a .int() y dice "Debe ser un número entero".
    commaToDot,
    z.coerce
      .number({ error: "Debe ser un número" })
      .int({ error: "Debe ser un número entero" })
      .min(min, { error: `Entre ${min} y ${max} ${unit}` })
      .max(max, { error: `Entre ${min} y ${max} ${unit}` })
      .optional(),
  );
