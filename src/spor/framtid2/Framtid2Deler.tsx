"use client";

import { ReactNode } from "react";
import { BodyShort, Button, Detail, Heading, Link, Modal, ProgressBar, Tag } from "@navikt/ds-react";
import { AktivitetsKort } from "@/components/aktivitetsplan/types";
import { kravStatus } from "./inndeling";
import { Hint } from "./refleksjoner";

export function AvtaltTag({ onKlikk }: { onKlikk: () => void }) {
  return (
    <button type="button" onClick={(e) => { e.stopPropagation(); onKlikk(); }} aria-label="Hva betyr Avtalt med Nav?">
      <Tag variant="info" size="small" className="cursor-pointer hover:opacity-80">Avtalt med Nav</Tag>
    </button>
  );
}

export function AvtaltInfoModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} header={{ heading: "Avtalt med Nav" }} width="small">
      <Modal.Body className="flex flex-col gap-3">
        <BodyShort>
          Dette har du og Nav blitt enige om. Veilederen din ser at du gjør det, og det kan ha betydning for ytelsen din.
        </BodyShort>
        <BodyShort>
          Veilederen ser hele planen din. Dette er det som kan ha betydning for ytelsen din.
        </BodyShort>
      </Modal.Body>
      <Modal.Footer>
        <Button onClick={onClose}>Greit</Button>
      </Modal.Footer>
    </Modal>
  );
}

export function SoknadKravKort({
  kort,
  onAvtaltKlikk,
  onApne,
  lenketekst = "Se og registrer søknader",
}: {
  kort: AktivitetsKort[];
  onAvtaltKlikk: () => void;
  onApne?: () => void;
  lenketekst?: string;
}) {
  const { antall, krav, oppfylt } = kravStatus(kort);
  return (
    <div className="rounded-xl bg-ax-bg-default shadow-sm p-6 flex flex-col gap-3 border-l-4 border-l-[var(--ax-border-accent)]">
      <div className="flex flex-wrap items-center gap-2">
        <Detail as="p" className="uppercase text-ax-text-neutral">Jobbsøking</Detail>
        <AvtaltTag onKlikk={onAvtaltKlikk} />
      </div>
      <Heading level="3" size="small">Søke på {krav} jobber i uka</Heading>
      <ProgressBar
        size="small"
        value={Math.min(antall, krav)}
        valueMax={krav}
        aria-labelledby="krav-status"
      />
      <BodyShort id="krav-status">
        {oppfylt
          ? `Bra jobbet! Du har søkt på ${antall} jobber siste 7 dager.`
          : `${antall} av ${krav} siste 7 dager.`}
      </BodyShort>
      {onApne && (
        <Link href="#" onClick={(e) => { e.preventDefault(); onApne(); }} className="self-start">
          {lenketekst}
        </Link>
      )}
    </div>
  );
}

export function Seksjon({ tittel, beskrivelse, children }: { tittel: string; beskrivelse?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 pt-2" aria-label={tittel}>
      <div>
        <Heading level="2" size="medium">{tittel}</Heading>
        {beskrivelse && <BodyShort className="text-ax-text-neutral-subtle">{beskrivelse}</BodyShort>}
      </div>
      {children}
    </section>
  );
}

// Samme utforming som forslagsradene, siden begge er noe nytt som venter på brukerens svar.
export function RefleksjonsRad({ kort, flere, onSvar }: { kort: AktivitetsKort; flere: number; onSvar: () => void }) {
  return (
    <div className="border border-ax-border-neutral-subtle rounded-xl shadow-sm bg-ax-bg-default px-3 py-2 flex items-center justify-between gap-4">
      <div className="flex flex-col gap-1">
        <Detail className="text-ax-text-neutral">REFLEKSJON</Detail>
        <Heading level="3" size="xsmall">Hvordan gikk det med {kort.title}?</Heading>
        {flere > 0 && <BodyShort size="small">{flere === 1 ? "1 søknad til venter" : `${flere} søknader til venter`}.</BodyShort>}
      </div>
      <Button variant="primary" size="xsmall" className="shrink-0" onClick={onSvar}>Svar</Button>
    </div>
  );
}

export function TrengerDinVurdering({ antall, children }: { antall: number; children: React.ReactNode }) {
  return (
    <section aria-labelledby="trenger-vurdering" className="rounded-2xl border-2 border-ax-border-warning bg-ax-bg-warning-soft p-4 flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <Heading level="2" size="small" id="trenger-vurdering">Trenger din vurdering</Heading>
        <Tag size="xsmall" variant="warning-moderate" data-color="warning">{antall} {antall === 1 ? "ny" : "nye"}</Tag>
      </div>
      <BodyShort size="small">Noe nytt har dukket opp, og vi trenger svaret ditt.</BodyShort>
      {children}
    </section>
  );
}

export function VeilederHint({ hint }: { hint: Hint[] }) {
  return (
    <section aria-label="Hint fra brukerens refleksjoner" className="rounded-xl bg-ax-bg-default shadow-sm p-5 flex flex-col gap-3 border-l-4 border-ax-border-warning">
      <Heading level="2" size="small">Fra brukerens refleksjoner</Heading>
      <ul className="list-none p-0 m-0 flex flex-col gap-3">
        {hint.map((h) => (
          <li key={h.overskrift}>
            <BodyShort weight="semibold">{h.overskrift}</BodyShort>
            <BodyShort>{h.tekst}</BodyShort>
          </li>
        ))}
      </ul>
    </section>
  );
}
