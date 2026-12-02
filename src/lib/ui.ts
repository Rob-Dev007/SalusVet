// ESTILOS DE BOTÓN COMPARTIDOS. Antes cada componente escribía su propia cadena de clases y cada
// botón se comportaba un poco distinto. Una sola fuente = misma apariencia y mismo hover en toda
// la app; cambiar el estilo de "los botones de peligro" es tocar UNA línea.
//
// Sin "server-only": lo usan Server y Client Components por igual (son solo strings).

type Variant = "primary" | "secondary" | "danger" | "dangerSolid" | "soft";
type Size = "sm" | "md" | "lg";

const base =
  // group: un ícono DENTRO del botón (la flecha →) puede reaccionar al hover del botón (group-hover:).
  "group inline-flex items-center justify-center rounded-lg " +
  // Al pasar el mouse el botón "se levanta" 1px y gana sombra: se nota que es clicable.
  // Deshabilitado: sin hover ni elevación (no promete algo que no va a pasar).
  "hover:-translate-y-px disabled:pointer-events-none disabled:opacity-60";

// El peso de la letra (font-*) y el espacio interno (gap-*) van AQUÍ y no en `base`: si base dijera
// font-medium y lg dijera font-semibold, chocarían y ganaría la que vaya después en el CSS generado.
const sizes: Record<Size, string> = {
  sm: "gap-1.5 px-3 py-1.5 text-xs font-medium",
  md: "gap-1.5 px-4 py-2 text-sm font-medium",
  // Llamados a la acción de la portada: más grandes y con más aire (área de toque cómoda en móvil).
  lg: "gap-2 px-5 py-3 text-sm font-semibold sm:px-6 sm:text-base",
};

const variants: Record<Variant, string> = {
  // Acción principal de la pantalla (una por zona, idealmente).
  primary: "bg-primary text-primary-foreground shadow-sm hover:bg-primary-hover hover:shadow-md hover:shadow-primary/30",
  // Acción secundaria: borde neutro que se tiñe de la marca al pasar el mouse.
  secondary: "border border-border bg-background text-foreground hover:border-primary hover:text-brand hover:shadow-md hover:shadow-primary/15",
  // Acción destructiva o que no se deshace fácil (cancelar una cita): roja en reposo con borde,
  // se RELLENA de rojo al pasar el mouse para que quede claro qué va a pasar antes del clic.
  danger: "border border-danger/50 text-danger hover:bg-danger hover:text-background hover:shadow-md hover:shadow-danger/25",
  // La decisión final de un diálogo destructivo ("Sí, cancelar"): relleno sólido desde el inicio.
  // Es una variante PROPIA y no "danger" + clases extra: en Tailwind, si dos clases chocan
  // (text-danger y text-background), no gana la que escribes al final sino la que va después en
  // el CSS generado. Mezclarlas daba texto rojo sobre fondo rojo.
  dangerSolid: "bg-danger text-background shadow-sm hover:shadow-md hover:shadow-danger/30 hover:brightness-110",
  // Llamado a la acción suave (ej. "Completar pre-consulta"): fondo celeste de la marca.
  soft: "bg-accent text-accent-foreground hover:bg-primary hover:text-primary-foreground hover:shadow-md hover:shadow-primary/25",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md") {
  return `${base} ${sizes[size]} ${variants[variant]}`;
}
