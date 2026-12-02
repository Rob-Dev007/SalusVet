import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/server/auth/session";
import { getPetHistory } from "@/server/clinical-records/clinical-record.service";
import { DomainError } from "@/server/shared/errors";
import { formatAge, sexLabels, speciesEmoji, speciesLabels } from "../labels";
import { RecordCard } from "./record-card";

export const metadata: Metadata = { title: "Historial clínico · SalusVet" };

// HISTORIAL CLÍNICO de una mascota. UNA página para dos públicos:
//   · Veterinario: fichas completas (signos vitales, examen, notas internas) y enlace a cada ficha.
//   · Dueño: solo sus mascotas, y de cada ficha solo diagnóstico, tratamiento e indicaciones.
// La página no decide qué ocultar: getPetHistory() ya devuelve los datos recortados según quién mira.
export default function PetHistoryPage({ params }: PageProps<"/pets/[id]">) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <Suspense fallback={<p className="text-sm text-muted">Cargando historial…</p>}>
        <History params={params} />
      </Suspense>
    </main>
  );
}

async function History({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;

  let history;
  try {
    history = await getPetHistory(user, id);
  } catch (error) {
    // Mascota ajena o inexistente: 404 en ambos casos, sin revelar cuál de los dos es.
    if (error instanceof DomainError && error.code === "NOT_FOUND") notFound();
    throw error;
  }
  const { pet } = history;

  const facts = [
    { label: "Raza", value: pet.breed },
    { label: "Sexo", value: sexLabels[pet.sex] },
    { label: "Edad", value: pet.birthDate && formatAge(pet.birthDate) },
    { label: "Peso", value: pet.weightKg && `${pet.weightKg.toString().replace(".", ",")} kg` },
  ];

  return (
    <>
      <Link href={history.view === "vet" ? "/agenda" : "/pets"} className="link-underline text-sm text-brand">
        ← {history.view === "vet" ? "Panel" : "Mis mascotas"}
      </Link>

      <header className="mt-4 flex items-center gap-4">
        <span aria-hidden className="grid size-16 shrink-0 place-items-center rounded-full bg-accent text-3xl">
          {speciesEmoji[pet.species]}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-medium tracking-wide text-brand uppercase">Historial clínico</p>
          <h1 className="truncate font-display text-3xl sm:text-4xl">{pet.name}</h1>
          <p className="text-sm text-muted">
            {speciesLabels[pet.species]}
            {history.view === "vet" && ` · Dueño: ${pet.owner.name}`}
          </p>
        </div>
      </header>

      <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-4">
        {facts.map((fact) => (
          <div key={fact.label} className="bg-background px-4 py-3">
            <dt className="text-xs text-muted">{fact.label}</dt>
            <dd className="mt-0.5 font-medium">{fact.value || <span className="font-normal text-muted">Sin registrar</span>}</dd>
          </div>
        ))}
      </dl>

      {pet.notes && (
        <p className="mt-4 rounded-xl bg-surface px-4 py-3 text-sm ring-1 ring-border">
          <span className="font-medium">Notas: </span>
          {pet.notes}
        </p>
      )}

      <section className="mt-10" aria-labelledby="consultas">
        <h2 id="consultas" className="font-display text-2xl">
          Consultas <span className="font-sans text-base text-muted">· {history.records.length}</span>
        </h2>

        {history.records.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted">
            {history.view === "vet"
              ? "Todavía no hay fichas clínicas. Se crean al marcar una cita como atendida."
              : "Aún no hay consultas registradas. Después de cada cita, aquí verás el diagnóstico y las indicaciones."}
          </p>
        ) : (
          // Línea de tiempo: un punto por consulta sobre una línea vertical (border-l), la más reciente arriba.
          <ol className="mt-6 flex flex-col gap-6 border-l-2 border-border pl-6">
            {history.view === "vet"
              ? history.records.map((record) => (
                  <li key={record.id} className="relative">
                    <TimelineDot />
                    <RecordCard view="vet" record={record} openHref={`/appointments/${record.appointment.id}/record`} />
                  </li>
                ))
              : history.records.map((record) => (
                  <li key={record.id} className="relative">
                    <TimelineDot />
                    <RecordCard view="owner" record={record} />
                  </li>
                ))}
          </ol>
        )}
      </section>
    </>
  );
}

function TimelineDot() {
  // -left: se ubica SOBRE la línea del <ol> (que está a la izquierda del padding).
  return <span aria-hidden className="absolute top-6 -left-[33px] size-4 rounded-full border-4 border-background bg-primary" />;
}
