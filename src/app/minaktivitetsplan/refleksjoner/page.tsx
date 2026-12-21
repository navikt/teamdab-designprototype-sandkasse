"use client";

import { Suspense, useState } from "react";
import { BodyShort, Button, Detail, Heading, Tag } from "@navikt/ds-react";
import { useAktivitetsKort } from "@/components/aktivitetsplan/useAktivitetsKort";
import { AktivitetsKort } from "@/components/aktivitetsplan/types";
import { RefleksjonModal, Svar } from "@/spor/framtid2/RefleksjonDeler";
import { VeilederHint } from "@/spor/framtid2/Framtid2Deler";
import { Framtid2Underside, useErVeileder } from "@/spor/framtid2/Framtid2Underside";
import {
  Refleksjon,
  erAvslag,
  lagHint,
  reflekterbare,
  sorterUbesvarte,
  ubesvarte,
  useRefleksjoner,
} from "@/spor/framtid2/refleksjoner";

const STATUS: Record<string, string> = {
  "sendt-soknad": "Søknaden er sendt",
  "venter-pa-kontakt": "Venter på å bli kontaktet",
  "cv-er-delt": "CV er delt med arbeidsgiver",
  "skal-pa-intervju": "Skal på intervju",
  "fatt-jobbtilbud": "Fått jobbtilbud",
  "ikke-fatt-jobben": "Ikke fått jobben",
};

function statusTekst(k: AktivitetsKort): string | undefined {
  const tag = k.tags.find((t) => STATUS[t]);
  return tag ? STATUS[tag] : undefined;
}

function Rad({ kort, r, erVeileder, onSvar }: { kort: AktivitetsKort; r?: Refleksjon; erVeileder: boolean; onSvar: () => void }) {
  const status = statusTekst(kort);
  return (
    <li className="rounded-xl bg-ax-bg-default shadow-sm p-5 flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <Detail className="uppercase text-ax-text-neutral">Stilling</Detail>
          <Heading level="3" size="small">{kort.title}</Heading>
          {status && <Tag variant={erAvslag(kort) ? "neutral" : "info"} size="small" className="self-start">{status}</Tag>}
        </div>
        {!erVeileder && (
          <Button variant={r ? "tertiary" : "primary"} size="small" onClick={onSvar}>
            {r ? "Endre svar" : "Svar"}
          </Button>
        )}
      </div>
      {r ? <Svar r={r} /> : erVeileder && <BodyShort className="text-ax-text-neutral-subtle">Ikke besvart ennå.</BodyShort>}
    </li>
  );
}

function Innhold() {
  const [kort] = useAktivitetsKort();
  const { refleksjoner, setRefleksjoner } = useRefleksjoner();
  const erVeileder = useErVeileder();
  const [apen, setApen] = useState<AktivitetsKort | null>(null);

  const alle = reflekterbare(kort);
  const venter = sorterUbesvarte(ubesvarte(kort, refleksjoner));
  const besvarte = alle.filter((k) => refleksjoner[k.id]);
  const hint = lagHint(kort, refleksjoner);

  return (
    <Framtid2Underside tittel={erVeileder ? "Brukerens refleksjoner" : "Refleksjoner"}>
      <BodyShort>
        {erVeileder
          ? "Brukeren svarer på noen spørsmål etter hver jobbsøknad. Bruk svarene som utgangspunkt for samtalen om jobbstrategi."
          : "Å se tilbake på søknadene dine kan hjelpe deg å justere kursen tidlig. Svar kort, og veilederen din kan se det og hjelpe deg videre."}
      </BodyShort>

      {erVeileder && hint.length > 0 && <VeilederHint hint={hint} />}

      {venter.length > 0 && (
        <section className="flex flex-col gap-3" aria-label={erVeileder ? "Ikke besvart" : "Venter på deg"}>
          <Heading level="2" size="medium">{erVeileder ? "Ikke besvart" : "Venter på deg"}</Heading>
          <ul className="list-none p-0 m-0 flex flex-col gap-3">
            {venter.map((k) => <Rad key={k.id} kort={k} erVeileder={erVeileder} onSvar={() => setApen(k)} />)}
          </ul>
        </section>
      )}

      {besvarte.length > 0 && (
        <section className="flex flex-col gap-3" aria-label="Besvart">
          <Heading level="2" size="medium">Besvart</Heading>
          <ul className="list-none p-0 m-0 flex flex-col gap-3">
            {besvarte.map((k) => <Rad key={k.id} kort={k} r={refleksjoner[k.id]} erVeileder={erVeileder} onSvar={() => setApen(k)} />)}
          </ul>
        </section>
      )}

      {alle.length === 0 && <BodyShort>Når du har søkt på en jobb, kan du tenke gjennom hvordan det gikk her.</BodyShort>}

      {apen && (
        <RefleksjonModal
          kort={apen}
          startVerdi={refleksjoner[apen.id]}
          onLagre={(r) => {
            setRefleksjoner((prev) => ({ ...prev, [apen.id]: r }));
            setApen(null);
          }}
          onClose={() => setApen(null)}
        />
      )}
    </Framtid2Underside>
  );
}

export default function RefleksjonerPage() {
  return (
    <Suspense>
      <Innhold />
    </Suspense>
  );
}
