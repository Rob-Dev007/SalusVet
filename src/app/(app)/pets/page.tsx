import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { icons } from "@/components/icons";
import { FormDisclosure, PageHeader } from "@/components/page-header";
import { buttonClass } from "@/lib/ui";
import { requireRole } from "@/server/auth/session";
import { listPetsByOwner } from "@/server/pets/pet.service";
import { CreatePetForm } from "./create-pet-form";
import { formatAge, sexLabels, speciesEmoji, speciesLabels } from "./labels";

export const metadata: Metadata = { title: "Mis mascotas · SalusVet" };

// La página es un Server Component. El marco (encabezado) se envía al instante; lo que depende del
// usuario y de la BD (formulario abierto o cerrado, listado) llega después dentro de <Suspense>.
export default function PetsPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
      <PageHeader
        eyebrow="Tu familia"
        title="Mis mascotas"
        description="Registra a tus mascotas una sola vez: luego agendas sus citas y ves su historial clínico desde aquí."
      />
      <Suspense fallback={<PetsSkeleton />}>
        <PetsContent />
      </Suspense>
    </main>
  );
}

// Componente async de servidor: consulta la BD vía el SERVICIO (nunca prisma aquí).
async function PetsContent() {
  const user = await requireRole("OWNER"); // Un VET que entre aquí va a su panel
  const pets = await listPetsByOwner(user.id);

  return (
    <>
      {/* Sin mascotas, registrar una es lo PRIMERO que hay que hacer: el formulario sale abierto. */}
      <div className="rise-in" style={{ animationDelay: "80ms" }}>
        <FormDisclosure title="Registrar una mascota" hint="Nombre, especie y, si los sabes, raza, edad y peso" open={pets.length === 0}>
          <CreatePetForm />
        </FormDisclosure>
      </div>

      {pets.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
            <icons.paw className="size-7" />
          </span>
          <p className="font-semibold">Aún no registraste mascotas</p>
          <p className="max-w-sm text-sm text-muted">Completa el formulario de arriba y tu mascota aparecerá aquí, lista para agendarle una cita.</p>
        </div>
      ) : (
        <section aria-labelledby="pets-title" className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <h2 id="pets-title" className="text-base font-semibold">
              Registradas
            </h2>
            <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-medium ring-1 ring-border">{pets.length}</span>
            <span aria-hidden className="h-px flex-1 bg-border" />
          </div>

          {/* Grilla: 1 columna en móvil, 2 desde tablet, 3 en pantallas anchas. */}
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {pets.map((pet, index) => (
              <li
                key={pet.id}
                className="rise-in group flex flex-col overflow-hidden rounded-2xl border border-border bg-background shadow-sm transition-shadow hover:shadow-lg hover:shadow-primary/10"
                style={{ animationDelay: `${120 + index * 50}ms` }}
              >
                {/* Cabecera con degradado de la marca: la tarjeta se reconoce de un vistazo. */}
                <div className="relative flex items-center gap-4 bg-linear-to-br from-accent to-surface px-5 pt-5 pb-4 dark:from-accent dark:to-surface">
                  <span
                    aria-hidden
                    className="grid size-14 shrink-0 place-items-center rounded-2xl bg-background text-3xl shadow-sm ring-1 ring-border transition-transform group-hover:scale-105 group-hover:-rotate-3"
                  >
                    {speciesEmoji[pet.species]}
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-2xl leading-tight">{pet.name}</h3>
                    <p className="truncate text-sm text-muted">
                      {speciesLabels[pet.species]}
                      {pet.breed && ` · ${pet.breed}`}
                    </p>
                  </div>
                </div>

                <div className="flex flex-1 flex-col gap-4 p-5">
                  {/* Datos como "chips". Si falta uno lo decimos: un hueco vacío hace dudar si es un error. */}
                  <dl className="grid grid-cols-3 gap-2 text-center text-sm">
                    {[
                      { label: "Sexo", value: sexLabels[pet.sex] },
                      {
                        label: "Edad",
                        value: pet.birthDate && formatAge(pet.birthDate),
                        title: pet.birthDate ? `Nació el ${pet.birthDate.toLocaleDateString("es", { timeZone: "UTC" })}` : undefined,
                      },
                      // weightKg es Prisma.Decimal (no number): lo convertimos a texto para mostrarlo
                      { label: "Peso", value: pet.weightKg && `${pet.weightKg.toString()} kg` },
                    ].map((row) => (
                      <div key={row.label} className="rounded-xl bg-surface px-2 py-2.5 ring-1 ring-border">
                        <dt className="text-[11px] tracking-wide text-muted uppercase">{row.label}</dt>
                        {/* Sin truncate: "4 años y 8 meses" salta de línea en vez de cortarse. */}
                        <dd className="mt-0.5 leading-tight font-semibold text-balance" title={row.title}>
                          {row.value || <span className="font-normal text-muted">—</span>}
                        </dd>
                      </div>
                    ))}
                  </dl>

                  {pet.notes && (
                    <p className="line-clamp-2 text-sm text-muted" title={pet.notes}>
                      <span className="font-medium text-foreground">Notas: </span>
                      {pet.notes}
                    </p>
                  )}

                  {/* mt-auto empuja las acciones al fondo: alineadas aunque las tarjetas midan distinto. */}
                  <div className="mt-auto flex flex-wrap gap-2 pt-1">
                    <Link href="/appointments" className={buttonClass("primary", "sm")}>
                      <icons.calendar className="size-4" />
                      Agendar cita
                    </Link>
                    <Link href={`/pets/${pet.id}`} className={buttonClass("secondary", "sm")}>
                      <icons.history className="size-4" />
                      Historial clínico
                    </Link>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function PetsSkeleton() {
  return (
    <div aria-hidden className="flex animate-pulse flex-col gap-6">
      <div className="h-[72px] rounded-2xl bg-surface" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-64 rounded-2xl bg-surface" />
        ))}
      </div>
    </div>
  );
}
