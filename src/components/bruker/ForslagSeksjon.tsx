"use client";

import { useState } from "react";
import { Alert, Button, Heading, Link, Modal, BodyShort, Detail } from "@navikt/ds-react";
import { AktivitetsKort } from "../aktivitetsplan/types";
import { getDatoTekst } from "../aktivitetsplan/datoVisning";

export type ForslagVisning = "varsel" | "liste";

interface ForslagSeksjonProps {
  forslag: AktivitetsKort[];
  visning: ForslagVisning;
  onGodta: (id: string) => void;
  onAvsla: (id: string) => void;
  onKortKlikk: (kort: AktivitetsKort) => void;
  // Veileder venter på brukerens svar og kan bare trekke forslaget tilbake.
  onTrekkTilbake?: (id: string) => void;
}

export function ForslagSeksjon({ forslag, visning, onGodta, onAvsla, onKortKlikk, onTrekkTilbake }: ForslagSeksjonProps) {
  const [open, setOpen] = useState(false);

  if (forslag.length === 0) return null;

  if (visning === "liste") {
    return (
      <section aria-label="Forslag til aktiviteter" className="flex flex-col gap-2">
        {forslag.map((k) => (
          <div key={k.id} className="border border-ax-border-neutral-subtle rounded-xl shadow-sm bg-ax-bg-default px-3 py-2 flex items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <Detail className="text-ax-text-neutral">FORSLAG</Detail>
              <Heading level="2" size="xsmall">{k.title}</Heading>
              {getDatoTekst(k) && <BodyShort size="small">{getDatoTekst(k)}</BodyShort>}
              <Link as="button" onClick={() => onKortKlikk(k)} className="text-sm">
                Detaljer
              </Link>
            </div>
            {onTrekkTilbake ? (
              <div className="flex items-center gap-3 shrink-0">
                <Detail className="text-ax-text-neutral-subtle">Venter på bruker</Detail>
                <Button variant="secondary" size="xsmall" onClick={() => onTrekkTilbake(k.id)}>Trekk tilbake</Button>
              </div>
            ) : (
              <div className="flex gap-2 shrink-0">
                <Button variant="primary" size="xsmall" onClick={() => onGodta(k.id)}>Godta</Button>
                <Button variant="secondary" size="xsmall" onClick={() => onAvsla(k.id)}>Avslå</Button>
              </div>
            )}
          </div>
        ))}
      </section>
    );
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="w-full text-left py-4">
        <Alert variant="warning" size="small">
          Du har {forslag.length} forslag til {forslag.length === 1 ? "aktivitet" : "aktiviteter"}. <span className="underline">Klikk for å åpne.</span>
        </Alert>
      </button>

      <Modal open={open} onClose={() => setOpen(false)} header={{ heading: "Forslag til aktiviteter" }} width="medium">
        <Modal.Body className="flex flex-col gap-4">
          {forslag.map((k) => (
            <div key={k.id} className="border border-ax-border-neutral-subtle rounded-xl p-3 flex flex-col gap-2">
              <Detail className="uppercase text-ax-text-neutral">{k.type}</Detail>
              <Heading level="3" size="xsmall">{k.title}</Heading>
              {getDatoTekst(k) && <BodyShort>{getDatoTekst(k)}</BodyShort>}
              <div className="flex gap-2 pt-1">
                <Button variant="primary" size="small" onClick={() => onGodta(k.id)}>Godta</Button>
                <Button variant="secondary" size="small" onClick={() => onAvsla(k.id)}>Avslå</Button>
              </div>
            </div>
          ))}
        </Modal.Body>
      </Modal>
    </>
  );
}
