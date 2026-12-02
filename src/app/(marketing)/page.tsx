// PORTADA DEL SITIO PÚBLICO. Una sola página con secciones (hero → servicios → nosotros →
// preguntas → contacto → llamada final). Cada sección es un componente pequeño de este archivo; los
// TEXTOS vienen de ./content.ts.
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { buttonClass } from "@/lib/ui";
import { about, clinic, emergencyWhatsappUrl, faqs, mapsUrl, type ServiceIconName, services, whatsappUrl } from "./content";

export default function Home() {
  return (
    <>
      <Hero />
      <Services />
      <About />
      <Faq />
      <Contact />
      <FinalCta />
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// HERO: lo primero que se ve. En 5 segundos debe responder "¿qué es esto y qué hago aquí?".
// ---------------------------------------------------------------------------------------------
function Hero() {
  return (
    <section className="px-4 pt-6 pb-12 sm:pt-10">
      {/* Banda azul marino FIJA en ambos temas: es identidad de marca. Usa bg-navy, el MISMO azul
          del fondo del logo, para que la imagen se funda con la banda sin que se vea su borde. */}
      <div className="mx-auto grid w-full max-w-6xl items-center gap-10 overflow-hidden rounded-3xl bg-navy px-6 py-12 text-white sm:px-12 sm:py-16 lg:grid-cols-[1.15fr_1fr] lg:py-20">
        {/* min-w-0: un hijo de grid NO se encoge por debajo de su palabra más larga (min-width: auto).
            Sin esto, "Profesionalismo" ensanchaba la columna y overflow-hidden recortaba el texto. */}
        <div className="max-w-2xl min-w-0">
          {/* Ubicación como "píldora": un dato de confianza (somos de aquí) antes del mensaje. */}
          <p className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-sm text-white">
            <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z" />
              <circle cx="12" cy="10" r="2.5" />
            </svg>
            {clinic.hero.location}
          </p>
          <p className="mt-6 text-sm font-medium tracking-wide text-[#d6e4f5] uppercase">{clinic.hero.eyebrow}</p>
          {/* text-4xl en móvil: "Profesionalismo" (15 letras) no cabía en 375 px a text-5xl.
              hyphens-auto: si aun así no cabe, el navegador la corta con guion (usa lang="es" del <html>
              para saber dónde se puede cortar una palabra en español). */}
          <h1 className="mt-3 font-display text-4xl leading-[1.05] hyphens-auto sm:text-6xl lg:text-7xl">
            {clinic.hero.title}
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/90">{clinic.description}</p>

          <div className="mt-8 flex flex-wrap gap-3">
            {/* Botones del hero: blanco sobre marino. No usan buttonClass porque sus colores
                dependen del FONDO marino fijo, no del tema de la página.
                · Principal: blanco sólido; en hover pasa a celeste, se eleva y la flecha avanza.
                · Secundario: solo borde; en hover se RELLENA de blanco (se invierte), así el
                  cambio se nota claramente (antes era un velo blanco del 10%, casi invisible). */}
            <Link
              href="/appointments"
              className="group inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3 text-base font-semibold text-navy shadow-lg shadow-black/15 hover:-translate-y-0.5 hover:bg-[#d6e4f5] hover:shadow-xl hover:shadow-black/25"
            >
              Agendar una cita
              <ArrowIcon />
            </Link>
            <a
              href="#servicios"
              className="inline-flex items-center rounded-lg border border-white/50 px-6 py-3 text-base font-semibold text-white hover:-translate-y-0.5 hover:border-white hover:bg-white hover:text-navy"
            >
              Ver servicios
            </a>
          </div>

          {/* Tres garantías cortas: responden objeciones antes de que aparezcan. */}
          <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/90">
            {["Citas en línea, sin llamar", "Pre-consulta antes de llegar", "Historial de tu mascota"].map((item) => (
              <li key={item} className="flex items-center gap-2">
                <CheckIcon />
                {item}
              </li>
            ))}
          </ul>
        </div>

        {/* LOGO / BANNER OFICIAL. En el HTML va DESPUÉS del texto (lo importante para buscadores y
            lectores de pantalla es el título), pero en móvil se muestra PRIMERO con order-first.
            loading="eager": está arriba de todo, así que no se espera al scroll para cargarlo
            (en Next 16, `priority` quedó obsoleto; la documentación recomienda eager). */}
        <div className="order-first mx-auto w-full max-w-[16rem] sm:max-w-xs lg:order-none lg:max-w-md">
          <Image
            src="/brand/salusvet-logo.png"
            alt="Logo de SalusVet: una vaca, un perro y un gato sobre un corazón. Atención y diagnóstico veterinario."
            width={500}
            height={500}
            loading="eager"
            sizes="(min-width: 1024px) 28rem, (min-width: 640px) 20rem, 16rem"
            // MÁSCARA: los bordes de la imagen se vuelven transparentes poco a poco. Al convertirla
            // a WebP, la compresión cambia apenas el tono del azul y se notaba un recuadro; con los
            // bordes difuminados, la imagen se funde con la banda aunque el tono no sea idéntico.
            // Dos degradados (horizontal y vertical) que se INTERSECTAN: solo el centro queda opaco.
            className="h-auto w-full [mask-composite:intersect] [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent),linear-gradient(to_bottom,transparent,black_5%,black_95%,transparent)]"
          />
        </div>
      </div>
    </section>
  );
}

// Flecha de los llamados a la acción. group-hover: se mueve cuando el mouse está sobre el BOTÓN
// (el padre con la clase "group"), no solo sobre la flecha. Invita a hacer clic: "por aquí se avanza".
function ArrowIcon() {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className="size-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 10h12M11 5l5 5-5 5" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="m5 10.5 3.2 3L15 7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// ---------------------------------------------------------------------------------------------
// Encabezado común de sección. `id` es el destino de las anclas del menú (#servicios...).
// scroll-mt-24: al saltar al ancla, deja espacio para el header fijo (si no, lo taparía).
// ---------------------------------------------------------------------------------------------
// `title` es ReactNode (no solo string) para poder resaltar una palabra con <em>, como en Nosotros.
function SectionHeading({ id, eyebrow, title, intro }: { id: string; eyebrow: string; title: ReactNode; intro?: string }) {
  return (
    <div id={id} className="max-w-2xl scroll-mt-24">
      <p className="text-sm font-medium tracking-wide text-brand uppercase">{eyebrow}</p>
      <h2 className="mt-2 font-display text-4xl leading-tight sm:text-5xl">{title}</h2>
      {intro && <p className="mt-4 text-lg leading-relaxed text-muted">{intro}</p>}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// SERVICIOS, en formato EDITORIAL. ¿Por qué no una grilla de tarjetas? Porque 6 tarjetas iguales
// es el patrón de cualquier plantilla. Las marcas de alta gama usan lo contrario: mucho aire,
// tipografía grande, líneas finas y un orden numerado que se lee como un índice.
//   · Izquierda: título fijo (sticky) que acompaña mientras recorres la lista.
//   · Derecha: filas numeradas separadas por divide-y (una línea entre cada fila).
// ---------------------------------------------------------------------------------------------
function Services() {
  return (
    <section className="px-4 py-20 sm:py-28">
      <div className="mx-auto grid w-full max-w-6xl gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
        {/* self-start + sticky: la columna se "pega" bajo el header mientras la lista avanza.
            Sin self-start, la columna mediría lo mismo que la lista y no tendría por dónde
            deslizarse (sticky necesita espacio libre dentro de su contenedor). */}
        <div className="flex flex-col gap-8 lg:sticky lg:top-28 lg:self-start">
          <SectionHeading
            id="servicios"
            eyebrow="Servicios"
            title="Cuidado integral, de la prevención a la cirugía"
            intro="Un mismo equipo acompaña a tu mascota en cada etapa, con protocolos claros y tiempo para explicarte cada decisión."
          />
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/appointments" className={buttonClass("primary", "lg")}>
              Agendar una cita
              <ArrowIcon />
            </Link>
            <a href="#contacto" className="link-underline text-base font-medium text-brand">
              ¿Dudas? Contáctanos
            </a>
          </div>
        </div>

        <ol className="divide-y divide-border border-y border-border">
          {services.map((service, index) => (
            <li key={service.title} className="group grid grid-cols-[auto_1fr_auto] items-start gap-x-6 py-7 sm:gap-x-10">
              {/* Número con ceros a la izquierda: 01, 02... (padStart). tabular-nums: todas las
                  cifras miden lo mismo, así los números quedan alineados en columna. */}
              <span className="font-display text-2xl text-muted tabular-nums transition-colors group-hover:text-brand sm:text-3xl">
                {String(index + 1).padStart(2, "0")}
              </span>

              <div className="transition-transform duration-300 group-hover:translate-x-1">
                <h3 className="font-display text-2xl leading-tight sm:text-3xl">{service.title}</h3>
                {/* Descripción: 17px en pantallas grandes y renglones de 28px. Con letra chica y gris claro
                    el ojo "resbala"; con más tamaño y contraste se lee de corrido. */}
                <p className="mt-2 max-w-md text-base leading-7 text-muted sm:text-[1.0625rem]">{service.description}</p>
              </div>

              {/* Ícono en un anillo fino que se RELLENA al pasar el mouse por la fila (group). */}
              <span className="grid size-12 shrink-0 place-items-center rounded-full border border-border text-brand transition-colors duration-300 group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground">
                <ServiceIcon name={service.icon} />
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

// Íconos de trazo, dibujados con SVG en línea: sin librería, heredan el color con currentColor.
// Record<ServiceIconName, ...> OBLIGA a tener un ícono para cada nombre usado en content.ts: si
// alguien agrega un servicio con icon: "dental" y no dibuja ese ícono, TypeScript marca error aquí.
const serviceIcons: Record<ServiceIconName, ReactNode> = {
  stethoscope: <path d="M6 3v5a4 4 0 0 0 8 0V3M10 12v2a5 5 0 0 0 10 0v-1M20 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" />,
  syringe: <path d="m18 2 4 4M17 7l3-3M14 4l6 6M8.5 9.5l6 6M5 13l6 6-2 2-6-6 2-2ZM11 7l6 6-6 6-6-6 6-6Z" />,
  tooth: <path d="M12 5.5C10.5 4 8.5 3 6.5 3.5 4 4.2 3.3 7 4 9.5c.6 2.2 1.3 3.6 1.7 6 .4 2.6.9 5.5 2.3 5.5 1.6 0 1.7-3 2.2-4.8.3-1 .9-1.7 1.8-1.7s1.5.7 1.8 1.7c.5 1.8.6 4.8 2.2 4.8 1.4 0 1.9-2.9 2.3-5.5.4-2.4 1.1-3.8 1.7-6 .7-2.5 0-5.3-2.5-6C15.5 3 13.5 4 12 5.5Z" />,
  scalpel: <path d="M3 21 14.5 9.5M13 4l7 7-3 3-7-7 3-3ZM3 21l3-1" />,
  bed: <path d="M3 5v15M3 16h18v4M21 16v-3a3 3 0 0 0-3-3h-7v6M7 13a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z" />,
  alert: <path d="M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />,
  barn: <path d="M3 21V10l9-6 9 6v11M3 21h18M9 21v-6h6v6M9 15l6 6M15 15l-6 6" />,
  scissors: <path d="M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12" />,
  home: <path d="M3 10.5 12 3l9 7.5M5 9v12h14V9M10 21v-6h4v6" />,
};

function ServiceIcon({ name }: { name: ServiceIconName }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
      {serviceIcons[name]}
    </svg>
  );
}

// ---------------------------------------------------------------------------------------------
// NOSOTROS:
//   fila 1 → historia y presentación del veterinario (izquierda) + su foto (derecha)
//   fila 2 → los valores, a todo el ancho, debajo de las dos columnas
// ---------------------------------------------------------------------------------------------
function About() {
  const { vet } = about;
  return (
    <section className="border-y border-border bg-surface px-4 py-20 sm:py-28">
      <div className="mx-auto w-full max-w-6xl">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <SectionHeading
              id="nosotros"
              eyebrow="Nosotros"
              title={
                <>
                  {/* Una palabra en cursiva y color de marca: el ojo se detiene ahí. "Corazón" conecta
                      con el logo (los animales sobre un corazón). */}
                  Ciencia veterinaria con <em className="text-brand italic">corazón</em>
                </>
              }
            />
            <p className="mt-6 text-lg leading-relaxed text-muted">{about.story}</p>

            {/* Firma del veterinario: una línea fina y su nombre en serif, como en una carta. */}
            <div className="mt-10 border-l-2 border-primary pl-5">
              <p className="font-display text-2xl leading-tight sm:text-3xl">{vet.name}</p>
              <p className="mt-1 text-sm font-medium tracking-wide text-brand uppercase">{vet.title}</p>
            </div>
          </div>

          <VetPortrait name={vet.name} title={vet.title} photo={vet.photo} />
        </div>

        {/* Valores DEBAJO del texto y de la foto. <dl> = lista de "término → definición":
            el lector de pantalla anuncia cada valor con su explicación. */}
        <dl className="mt-16 grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-3">
          {about.values.map((value, index) => (
            // gap-px + fondo bg-border en el contenedor = líneas divisorias de 1px entre celdas,
            // sin tener que poner bordes a cada una (y sin bordes dobles donde se tocan).
            <div key={value.title} className="bg-background p-6 sm:p-8">
              <span className="font-display text-sm text-muted tabular-nums">{String(index + 1).padStart(2, "0")}</span>
              <dt className="mt-3 font-display text-2xl">{value.title}</dt>
              <dd className="mt-2 text-base leading-7 text-muted">{value.text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

// Retrato del veterinario. Con foto: next/image (la optimiza, la sirve en el tamaño justo y en
// formatos modernos como WebP/AVIF). Sin foto todavía: un marco con sus iniciales, para que el
// diseño no se rompa mientras llega la imagen real.
function VetPortrait({ name, title, photo }: { name: string; title: string; photo: string | null }) {
  return (
    // aspect-[4/5]: el marco SIEMPRE mide lo mismo (vertical, como un retrato), haya foto o no.
    // Así la página no "salta" cuando la imagen termina de cargar.
    <figure className="relative mx-auto aspect-[4/5] w-full max-w-md overflow-hidden rounded-3xl bg-navy shadow-xl lg:max-w-none">
      {photo ? (
        <Image
          src={photo}
          alt={`${name}, ${title.toLowerCase()} de SalusVet`}
          fill // Ocupa todo el marco (el <figure> es relative)
          sizes="(min-width: 1024px) 40vw, (min-width: 448px) 448px, 100vw" // Qué tamaño pedir según la pantalla
          className="object-cover"
        />
      ) : (
        <div aria-hidden className="grid size-full place-items-center">
          <span className="font-display text-8xl text-white/90">{portraitInitials(name)}</span>
        </div>
      )}
      {/* Pie de foto sobre un degradado: el texto se lee aunque la foto sea clara abajo. */}
      <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-6 pt-16 pb-6 text-white">
        <p className="font-display text-xl">{name}</p>
        <p className="text-sm text-white/80">{title}</p>
      </figcaption>
    </figure>
  );
}

// "Lennin Fabricio Gómez Jiménez" → "LG". En los nombres hispanos de 4 palabras (2 nombres +
// 2 apellidos) las iniciales que identifican son el PRIMER nombre y el PRIMER apellido (la 3.ª palabra).
function portraitInitials(fullName: string) {
  const words = fullName.trim().split(/\s+/);
  const surname = words.length >= 4 ? words[2] : words[words.length - 1];
  return `${words[0][0]}${surname[0]}`.toUpperCase();
}

// ---------------------------------------------------------------------------------------------
// PREGUNTAS FRECUENTES con <details>/<summary>: el acordeón NATIVO de HTML.
//   · Se abre y cierra sin JavaScript (funciona incluso antes de que React cargue).
//   · Teclado y lector de pantalla incluidos: Tab llega a cada pregunta, Enter la abre, y se anuncia
//     como "expandido/contraído". Hacer esto a mano con useState y aria-expanded es fácil de romper.
//   · Ctrl+F encuentra texto aunque la respuesta esté cerrada (Chrome abre el <details> solo).
// ---------------------------------------------------------------------------------------------
function Faq() {
  return (
    <section className="px-4 py-20 sm:py-28">
      <div className="mx-auto grid w-full max-w-6xl gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
        {/* Mismo truco que en Servicios: sticky + self-start para que el título acompañe mientras
            se leen las preguntas (sobre todo cuando varias están abiertas y la lista crece). */}
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading
            id="preguntas"
            eyebrow="Preguntas frecuentes"
            title="Lo que suelen preguntarnos"
            intro="¿No encuentras tu respuesta? Escríbenos por WhatsApp y te ayudamos."
          />
        </div>

        <div className="divide-y divide-border border-y border-border">
          {faqs.map((faq) => (
            // group: para que el ícono "+" reaccione al estado ABIERTO del <details> (group-open:).
            <details key={faq.question} className="group py-2">
              {/* list-none + [&::-webkit-details-marker]:hidden: ocultan el triángulo nativo, que se
                  ve distinto en cada navegador. Ponemos nuestro propio ícono. */}
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-4 [&::-webkit-details-marker]:hidden">
                <span className="font-display text-xl leading-snug sm:text-2xl">{faq.question}</span>
                <span
                  aria-hidden
                  className="grid size-9 shrink-0 place-items-center rounded-full border border-border text-brand transition duration-300 group-open:rotate-45 group-open:border-primary group-open:bg-primary group-open:text-primary-foreground"
                >
                  {/* Un "+" que, girado 45°, se convierte en "×": un solo ícono para dos estados. */}
                  <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
                    <path d="M10 4v12M4 10h12" />
                  </svg>
                </span>
              </summary>
              <p className="max-w-2xl pr-14 pb-5 text-base leading-7 text-muted sm:text-[1.0625rem]">{faq.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------------------------
// CONTACTO Y UBICACIÓN.
// El mapa es un ENLACE a Google Maps, no un <iframe> incrustado. Un mapa incrustado:
//   · carga ~1 MB de scripts de Google en CADA visita (la portada dejaría de ser liviana),
//   · avisa a Google de cada visitante (cookies de terceros) aunque nadie mire el mapa.
// Con un enlace, solo quien quiere llegar abre el mapa, en su app de mapas, con navegación incluida.
// ---------------------------------------------------------------------------------------------
function Contact() {
  return (
    <section className="border-t border-border bg-surface px-4 py-20 sm:py-28">
      <div className="mx-auto grid w-full max-w-6xl gap-12 lg:grid-cols-2 lg:gap-20">
        <div>
          <SectionHeading
            id="contacto"
            eyebrow="Contacto"
            title="Te esperamos en Loja"
            intro="Agenda en línea cuando quieras, o contáctanos por el medio que prefieras."
          />

          {/* <address>: la etiqueta HTML para datos de contacto. Los buscadores y lectores de
              pantalla entienden que esto ES la información de contacto del sitio. */}
          <address className="mt-10 flex flex-col gap-4 not-italic">
            <ContactRow label="Dirección">
              {clinic.address}, {clinic.city}
            </ContactRow>
            <ContactRow label="Teléfono">
              {/* Un solo número: al pulsarlo abre el chat de WhatsApp (wa.me), no el marcador. */}
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="link-underline inline-flex items-center gap-2 text-foreground"
              >
                <WhatsAppIcon />
                {clinic.phone}
              </a>
            </ContactRow>
            <ContactRow label="Facebook">
              <a href={clinic.facebook.url} target="_blank" rel="noopener noreferrer" className="link-underline text-foreground">
                {clinic.facebook.handle}
              </a>
            </ContactRow>
            <ContactRow label="Correo">
              {/* mailto: abre la app de correo del visitante con el destinatario ya puesto.
                  El texto del enlace es una ACCIÓN ("Enviar un mensaje"), no la dirección. */}
              <a href={`mailto:${clinic.email}`} className="link-underline text-foreground">
                Enviar un mensaje
              </a>
            </ContactRow>
          </address>
        </div>

        <div className="flex flex-col gap-6">
          <div className="rounded-2xl border border-border bg-background p-6 sm:p-8">
            <h3 className="font-display text-2xl">Horario de atención</h3>
            {/* <dl>: cada fila es "días → horas". */}
            <dl className="mt-4 divide-y divide-border">
              {clinic.hours.map((row) => (
                <div key={row.days} className="flex items-center justify-between gap-4 py-3 text-sm">
                  <dt className="text-muted">{row.days}</dt>
                  <dd className="font-medium tabular-nums">{row.time}</dd>
                </div>
              ))}
              <div className="flex items-center justify-between gap-4 py-3 text-sm">
                <dt className="font-medium text-danger">
                  {clinic.emergency.label} <span className="font-normal">· {clinic.emergency.hours}</span>
                </dt>
                <dd>
                  {/* wa.me abre el CHAT (con el mensaje de emergencia ya escrito); desde ahí, el
                      botón de teléfono de WhatsApp inicia la llamada. No existe un enlace web que
                      empiece una llamada de WhatsApp directamente. */}
                  <a
                    href={emergencyWhatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link-underline inline-flex items-center gap-1.5 font-medium text-danger"
                  >
                    <WhatsAppIcon />
                    {clinic.emergency.cta}
                  </a>
                </dd>
              </div>
            </dl>
          </div>

          {/* Tarjeta de "mapa": decorativa (una cuadrícula como de plano) con el botón real. */}
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative flex min-h-48 flex-col justify-end overflow-hidden rounded-2xl bg-navy p-6 text-white sm:p-8"
          >
            <span
              aria-hidden
              className="absolute inset-0 bg-[linear-gradient(rgb(255_255_255/0.08)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.08)_1px,transparent_1px)] bg-[size:28px_28px]"
            />
            <span aria-hidden className="absolute top-1/2 left-1/2 grid size-12 -translate-1/2 place-items-center rounded-full bg-white text-navy shadow-lg transition-transform duration-300 group-hover:-translate-y-[60%]">
              <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z" />
                <circle cx="12" cy="10" r="2.5" />
              </svg>
            </span>
            <span className="relative flex items-center justify-between gap-4">
              <span>
                <span className="block font-display text-xl">Cómo llegar</span>
                <span className="block text-sm text-white/90">Abrir la ubicación en Google Maps</span>
              </span>
              <span aria-hidden className="text-2xl transition-transform group-hover:translate-x-1">→</span>
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}

// Logo de WhatsApp en línea (hereda el color del texto con currentColor).
function WhatsAppIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-4 shrink-0" fill="currentColor">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2c0 1.3.9 2.5 1 2.7.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z" />
    </svg>
  );
}

function ContactRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[6.5rem_1fr] gap-4 border-b border-border pb-4 text-sm sm:text-base">
      <span className="text-muted">{label}</span>
      <span>{children}</span>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// LLAMADA FINAL: quien llegó hasta abajo ya se informó; le damos la acción a mano, sin volver arriba.
//
// ¿Qué la hace "premium"? No es agregar cosas, es el TRATAMIENTO:
//   · Marino fijo, como el hero: la página abre y cierra con el mismo color (efecto "sujetalibros").
//   · Profundidad sutil: dos halos de luz (radial-gradient) y anillos finos, todo decorativo y tenue.
//   · Tipografía grande en serif con UNA palabra en cursiva: la misma voz que el resto del sitio.
//   · Una fila de datos de confianza separada por líneas finas, como la ficha de una marca de lujo.
// ---------------------------------------------------------------------------------------------
const trustFacts = [
  { value: "24 h", label: "Emergencias, todos los días" },
  { value: "1 min", label: "Para agendar en línea" },
  { value: "Loja", label: "Barrio Nuevo Amanecer" },
] as const;

function FinalCta() {
  return (
    <section className="px-4 py-16 sm:py-24">
      {/* isolate: crea un contexto de apilamiento propio, así la decoración con -z-10 queda DETRÁS
          del contenido pero DENTRO de la tarjeta (sin isolate se iría detrás de toda la página).
          overflow-clip y NO overflow-hidden: los anillos sobresalen por la derecha, y una caja
          "hidden" sigue siendo DESPLAZABLE por código (scrollIntoView, un ancla o al enfocar un botón
          con Tab): el contenido se corría 160 px a la izquierda. "clip" recorta igual pero prohíbe
          cualquier desplazamiento. */}
      <div className="relative isolate mx-auto w-full max-w-6xl overflow-clip rounded-[2rem] bg-navy px-6 py-14 text-white shadow-2xl shadow-navy/30 sm:px-14 sm:py-20">
        {/* DECORACIÓN (aria-hidden: no aporta información, el lector de pantalla la ignora). */}
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          {/* Halo celeste arriba a la derecha y halo oscuro abajo a la izquierda: dan volumen. */}
          <div className="absolute -top-40 -right-24 size-[34rem] rounded-full bg-[radial-gradient(circle,rgb(214_228_245/0.22),transparent_65%)]" />
          <div className="absolute -bottom-48 -left-32 size-[30rem] rounded-full bg-[radial-gradient(circle,rgb(0_0_0/0.28),transparent_65%)]" />
          {/* Anillos concéntricos finos: eco del círculo del logo. */}
          <div className="absolute top-1/2 -right-40 size-[36rem] -translate-y-1/2 rounded-full border border-white/10" />
          <div className="absolute top-1/2 -right-20 size-[26rem] -translate-y-1/2 rounded-full border border-white/10" />
          {/* Filo de luz en el borde superior: el "brillo" de una superficie pulida. */}
          <div className="absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent" />
        </div>

        <div className="grid items-end gap-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-16">
          <div>
            {/* Eyebrow con una línea delante: detalle editorial. */}
            <p className="flex items-center gap-3 text-sm font-medium tracking-[0.2em] text-[#d6e4f5] uppercase">
              <span aria-hidden className="h-px w-8 bg-[#d6e4f5]/60" />
              Agenda tu visita
            </p>
            <h2 className="mt-5 font-display text-4xl leading-[1.05] text-balance sm:text-5xl lg:text-6xl">
              Tu mascota merece <em className="text-[#d6e4f5] italic">el mejor</em> cuidado
            </h2>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/90">
              Agenda en línea en un minuto, o escríbenos por WhatsApp si tienes una duda antes de venir.
            </p>
          </div>

          {/* Acciones apiladas a la derecha, a todo el ancho de su columna: botones grandes y
              fáciles de tocar. En móvil quedan debajo del texto. */}
          <div className="flex flex-col gap-3">
            <Link
              href="/appointments"
              className="group inline-flex items-center justify-between gap-4 rounded-xl bg-white px-6 py-4 text-base font-semibold text-navy shadow-lg shadow-black/20 hover:-translate-y-0.5 hover:bg-[#d6e4f5] hover:shadow-xl hover:shadow-black/30"
            >
              Agendar una cita
              {/* La flecha vive en un círculo marino que se llena al pasar el mouse. */}
              <span className="grid size-9 place-items-center rounded-full bg-navy text-white">
                <ArrowIcon />
              </span>
            </Link>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center justify-between gap-4 rounded-xl border border-white/30 bg-white/5 px-6 py-4 text-base font-semibold text-white backdrop-blur-sm hover:-translate-y-0.5 hover:border-white/60 hover:bg-white/15"
            >
              <span className="inline-flex items-center gap-2.5">
                <WhatsAppIcon />
                Escribir por WhatsApp
              </span>
              <span className="grid size-9 place-items-center rounded-full border border-white/30 transition-colors group-hover:border-white group-hover:bg-white group-hover:text-navy">
                <ArrowIcon />
              </span>
            </a>
          </div>
        </div>

        {/* Ficha de confianza: <dl> porque cada dato es "valor → qué significa". divide-x pone una
            línea fina ENTRE columnas (no antes de la primera ni después de la última). */}
        <dl className="mt-14 grid grid-cols-3 divide-x divide-white/15 border-t border-white/15 pt-8">
          {trustFacts.map((fact) => (
            // flex-col-reverse: en el HTML va primero <dt> (la etiqueta, como exige <dl>), pero se
            // MUESTRA primero el número grande. El orden visual cambia; el semántico no.
            <div key={fact.label} className="flex flex-col-reverse gap-1 px-3 first:pl-0 sm:px-8">
              <dt className="text-xs leading-snug text-white/80 sm:text-sm">{fact.label}</dt>
              <dd className="font-display text-2xl sm:text-4xl">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
