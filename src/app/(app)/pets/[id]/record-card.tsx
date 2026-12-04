// TARJETA DE UNA FICHA CLÍNICA en el historial. Server Component: solo pinta lo que recibe.
//
// Para el dueño, el componente recibe una ficha que YA viene sin examen ni notas internas (el
// servicio no los lee). Este componente no "oculta" nada: no puede mostrar lo que no le llegó.
import Link from "next/link";
import type { ReactNode } from "react";
import { formatClinicDateTime } from "@/lib/clinic-time";
import type { OwnerRecord, VetRecord } from "@/server/clinical-records/clinical-record.service";

type Props = { view: "vet"; record: VetRecord; openHref?: string } | { view: "owner"; record: OwnerRecord };

export function RecordCard(props: Props) {
  const { record } = props;
  const edited = record.updatedAt.getTime() - record.createdAt.getTime() > 60_000; // Más de 1 min después

  return (
    <article className="rounded-xl border border-border bg-background p-5">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-semibold first-letter:uppercase">{formatClinicDateTime(record.appointment.scheduledAt)}</p>
          <p className="text-sm text-muted">
            {record.author.name}
            {edited && <span title={`Editada: ${formatClinicDateTime(record.updatedAt)}`}> · editada</span>}
          </p>
        </div>
        {/* "Abrir" y no "Editar": la página de la ficha decide si este vet puede editarla (si es su autor). */}
        {props.view === "vet" && props.openHref && (
          <Link href={props.openHref} className="link-underline text-sm font-medium text-brand">
            Abrir ficha
          </Link>
        )}
      </header>

      <p className="mt-3 text-sm">
        <span className="text-muted">Motivo: </span>
        {record.appointment.reason}
      </p>

      {props.view === "vet" && <Vitals record={props.record} />}

      <dl className="mt-4 grid gap-4">
        {props.view === "vet" && (
          <>
            <Entry label="Anamnesis">{props.record.anamnesis}</Entry>
            <Entry label="Examen físico">{props.record.physicalExam}</Entry>
            <Entry label="Sistema músculo-esquelético">{props.record.musculoskeletalSystem}</Entry>
            <Entry label="Sistema nervioso">{props.record.nervousSystem}</Entry>
          </>
        )}
        <Entry label="Diagnóstico presuntivo" strong>
          {record.presumptiveDiagnosis}
        </Entry>
        <Entry label="Diagnóstico definitivo" strong>
          {record.definitiveDiagnosis}
        </Entry>
        <Entry label="Tratamiento">{record.treatment}</Entry>
        <Entry label="Indicaciones">{record.instructions}</Entry>
        {record.nextCheckup && (
          <Entry label="Próximo control">
            {/* Columna DATE (medianoche UTC): se formatea EN UTC, si no en Ecuador saldría el día anterior. */}
            {new Intl.DateTimeFormat("es", { timeZone: "UTC", dateStyle: "full" }).format(record.nextCheckup)}
          </Entry>
        )}
        {props.view === "vet" && props.record.internalNotes && (
          <Entry label="Notas internas" muted>
            {props.record.internalNotes}
          </Entry>
        )}
      </dl>
    </article>
  );
}

// Signos vitales en una fila de "chips". Solo los que se tomaron.
function Vitals({ record }: { record: VetRecord }) {
  const items = [
    record.weightKg && `${record.weightKg.toString().replace(".", ",")} kg`,
    record.temperatureC && `${record.temperatureC.toString().replace(".", ",")} °C`,
    record.heartRate && `${record.heartRate} lpm`,
    record.respiratoryRate && `${record.respiratoryRate} rpm`,
  ].filter(Boolean);
  if (items.length === 0) return null;
  return (
    <ul aria-label="Signos vitales" className="mt-3 flex flex-wrap gap-2">
      {items.map((item) => (
        <li key={item as string} className="rounded-full bg-surface px-3 py-1 text-sm tabular-nums ring-1 ring-border">
          {item}
        </li>
      ))}
    </ul>
  );
}

function Entry({ label, children, strong, muted }: { label: string; children: ReactNode; strong?: boolean; muted?: boolean }) {
  if (children === null || children === undefined || children === "") return null; // Campo vacío: no se muestra
  return (
    <div className={muted ? "rounded-lg bg-surface p-3" : undefined}>
      <dt className="text-xs font-semibold tracking-wide text-muted uppercase">{label}</dt>
      {/* whitespace-pre-line: respeta los saltos de línea que escribió el vet (una receta en varias líneas). */}
      <dd className={`mt-1 whitespace-pre-line ${strong ? "text-base font-medium" : "text-sm"}`}>{children}</dd>
    </div>
  );
}
