// CONTENIDO DEL SITIO PÚBLICO, como DATOS (no como JSX).
//
// Mismo patrón que el cuestionario (domain/questionnaire.ts): los textos viven en un objeto y las
// páginas los RECORREN para pintarlos. Ventajas:
//   · Cambiar un horario o agregar un servicio es editar UNA línea aquí, sin tocar el diseño.
//   · Quien no programa puede revisar este archivo y entender qué dice el sitio.
//   · Mañana estos datos podrían venir de un CMS o de la BD sin rehacer los componentes.
//
// ⚠️ PROVISIONAL: casi todo es texto de ejemplo. Lo marcado con `provisional: true` (o con el
// comentario PROVISIONAL) se reemplaza por los datos reales de la clínica antes de publicar.

export const clinic = {
  name: "SalusVet",
  tagline: "Atención y diagnóstico veterinario en Loja",
  // Textos del hero (lo primero que se ve).
  hero: {
    location: "Loja - Ecuador",
    eyebrow: "Atención y diagnóstico veterinario",
    title: "Profesionalismo y respeto en cada visita",
  },
  description:
    "Medicina preventiva, diagnóstico y cirugía para perros, gatos y otras especies, con citas en línea y un equipo que te explica cada paso.",
  city: "Loja, Ecuador",
  address: "Av. Benjamín Carrión, entre Mariana Córdova y Santiago Fernández García, barrio Nuevo Amanecer (cerca de Los Operadores)",
  // Un solo número de contacto, y TODO enlace a él abre WhatsApp (decisión de la clínica: atiende
  // por ahí, también las emergencias). Dos formatos del mismo número:
  //   · phone:    cómo lo LEE una persona (con espacios, formato local).
  //   · whatsapp: lo que pide wa.me → internacional SIN "+" ni espacios. En Ecuador se quita el
  //               0 inicial del celular: 0939286447 → 593 939286447.
  phone: "093 928 6447",
  whatsapp: "593939286447",
  email: "salusvet164@gmail.com",
  facebook: {
    handle: "@SalusVet", // Lo que se MUESTRA
    url: "https://www.facebook.com/profile.php?id=61588370987909", // A dónde LLEVA
  },
  // PROVISIONAL: horario de atención (las citas en línea usan 08:00–17:30, ver lib/clinic-time.ts).
  hours: [
    { days: "Lunes a viernes", time: "08:00 – 18:00" },
    { days: "Sábados", time: "09:00 – 13:00" },
  ],
  // Emergencias va aparte del horario: no es una franja horaria, es una ACCIÓN (contactar ya).
  emergency: { label: "Emergencias", hours: "24 horas", cta: "Realizar llamada" },
} as const;

// Enlaces del menú del sitio: anclas (#) a las secciones de la MISMA página.
export const sections = [
  { id: "servicios", label: "Servicios" },
  { id: "nosotros", label: "Nosotros" },
  { id: "preguntas", label: "Preguntas" },
  { id: "contacto", label: "Contacto" },
] as const;

// SERVICIOS. `icon` es el NOMBRE de un ícono (ver ServiceIcon en page.tsx): aquí solo hay datos,
// nada de JSX. Así este archivo se puede leer y editar sin saber React.
// Lista OFICIAL, tomada del flyer de la clínica. Las DESCRIPCIONES son provisionales: revisarlas
// con el veterinario (no prometer en la web algo que la clínica no hace).
export const services = [
  {
    icon: "alert",
    title: "Emergencias 24 horas",
    description: "Atención a cualquier hora, todos los días. Escríbenos antes de venir y te esperamos preparados.",
  },
  {
    icon: "stethoscope",
    title: "Medicina interna",
    description: "Diagnóstico y tratamiento de enfermedades, con un plan explicado paso a paso.",
  },
  {
    icon: "syringe",
    title: "Vacunación y desparasitación",
    description: "Calendario de vacunas y desparasitación al día, según la edad y el estilo de vida de tu mascota.",
  },
  {
    icon: "tooth",
    title: "Profilaxis dental",
    description: "Limpieza dental para prevenir el sarro, el mal aliento y las infecciones de encías.",
  },
  {
    icon: "scalpel",
    title: "Cirugía de tejidos blandos",
    description: "Esterilizaciones y otros procedimientos programados, con anestesia monitorizada.",
  },
  {
    icon: "bed",
    title: "Hospitalización",
    description: "Observación y tratamiento continuo cuando tu mascota necesita quedarse con nosotros.",
  },
  {
    icon: "barn",
    title: "Animales de producción",
    description: "Servicios veterinarios para ganado y otras especies de producción.",
  },
  {
    icon: "scissors",
    title: "Estética",
    description: "Baño, corte y cuidado del pelaje para que tu mascota se vea y se sienta bien.",
  },
  {
    icon: "home",
    title: "Servicios a domicilio",
    description: "Atendemos en tu casa o finca cuando trasladar al animal no es posible o es muy estresante.",
  },
] as const;

export type ServiceIconName = (typeof services)[number]["icon"];

// NOSOTROS.
// La historia y los valores son PROVISIONALES. El veterinario es real: publicar su nombre y su foto
// requiere su consentimiento (ya lo tiene la clínica, que es quien encarga el sitio).
export const about = {
  story:
    "SalusVet nació en Loja con una idea simple: que cada visita al veterinario sea clara y tranquila, para la mascota y para su familia. Combinamos medicina basada en evidencia con herramientas digitales que te ahorran tiempo.",
  vet: {
    name: "Lennin Fabricio Gómez Jiménez",
    title: "Médico veterinario",
    // Foto: ponla en public/team/ (ej. public/team/lennin-gomez.jpg) y escribe aquí su ruta
    // "/team/lennin-gomez.jpg". Mientras sea null, se muestra un marco con sus iniciales.
    // Formato recomendado: vertical (4:5), al menos 800 × 1000 px.
    photo: "/team/lennin-gomez.jpg" as string | null,
  },
  values: [
    { title: "Claridad", text: "Te explicamos el diagnóstico y las opciones, sin tecnicismos." },
    { title: "Respeto", text: "Por cada animal y por las decisiones de su familia." },
    { title: "Rigor", text: "Protocolos actualizados y seguimiento de cada caso." },
  ],
} as const;

// PREGUNTAS FRECUENTES. PROVISIONAL: respuestas de ejemplo; revisar con la clínica (sobre todo
// precios, formas de pago y emergencias).
export const faqs = [
  {
    question: "¿Cómo agendo una cita?",
    answer:
      "Crea tu cuenta, registra a tu mascota y elige veterinario, fecha y turno en la sección Citas. Te toma un minuto y recibes la confirmación en la misma app.",
  },
  {
    question: "¿Qué es la pre-consulta?",
    answer:
      "Antes de la cita puedes contarnos los síntomas con un cuestionario corto. Así el veterinario te recibe preparado y, si detectamos una señal de alarma, te pedimos venir de inmediato.",
  },
  {
    question: "¿Atienden emergencias?",
    answer:
      "Sí, las 24 horas, todos los días. Si tu mascota convulsiona, no respira bien, sangra mucho o comió algo tóxico, contáctanos por WhatsApp antes de venir (en Contacto, «Realizar llamada») para prepararnos a tu llegada.",
  },
  {
    question: "¿Qué debo llevar a la consulta?",
    answer:
      "El carné de vacunas si lo tienes, los medicamentos que esté tomando y, si es posible, una foto o video del síntoma (por ejemplo, una tos o una cojera).",
  },
  {
    question: "¿Puedo cancelar o cambiar mi cita?",
    answer:
      "Sí, desde la sección Citas puedes cancelarla y elegir otro turno. Te pedimos hacerlo con anticipación para liberar el horario a otra familia.",
  },
  {
    question: "¿Qué formas de pago aceptan?",
    answer: "Efectivo y transferencia bancaria.",
  },
] as const;

// UBICACIÓN EXACTA, en coordenadas. Buscar por texto ("entre X y Y") obliga a Google a ADIVINAR, y a
// veces marca la esquina equivocada. Este punto es el MEDIO de la cuadra: se calculó con los dos
// cruces de la Av. Benjamín Carrión en OpenStreetMap (con Mariana Córdova y con Santiago Fernández
// García, a ~50 m uno del otro). Si la puerta de la clínica está más hacia una esquina, se ajusta aquí.
export const coordinates = { lat: -4.02054, lng: -79.21959 } as const;

// Con "query=lat,lng" Google Maps pone el pin EXACTAMENTE ahí (y ofrece "Cómo llegar" desde ese punto).
export const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${coordinates.lat},${coordinates.lng}`;

// Enlaces de WhatsApp con el mensaje YA ESCRITO (el dueño solo pulsa "enviar"). encodeURIComponent
// convierte espacios, tildes y "?" en un formato válido dentro de una URL.
const whatsappTo = (message: string) => `https://wa.me/${clinic.whatsapp}?text=${encodeURIComponent(message)}`;

export const whatsappUrl = whatsappTo("Hola SalusVet, quisiera información para agendar una cita.");
// En una emergencia el primer mensaje ya dice lo importante: el equipo lo ve y prioriza al instante.
export const emergencyWhatsappUrl = whatsappTo("Hola SalusVet, tengo una EMERGENCIA con mi mascota.");
