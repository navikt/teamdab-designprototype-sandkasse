"use client";

import { useState } from "react";
import { BodyShort, Button, Checkbox, CheckboxGroup, Detail, Modal, Radio, RadioGroup, Textarea } from "@navikt/ds-react";
import { AktivitetsKort } from "@/components/aktivitetsplan/types";
import { Intervju, JUSTERINGER, JusteringId, Refleksjon, erAvslag } from "./refleksjoner";

const INTERVJU_TEKST: Record<Intervju, string> = { ja: "Ja", nei: "Nei", "ikke-enda": "Vet ikke ennå" };

export function Svar({ r }: { r: Refleksjon }) {
  const justeringer = r.justere.map((j) => JUSTERINGER.find((x) => x.id === j)?.tekst).filter(Boolean);
  if (r.sendt === "nei") {
    return (
      <dl className="m-0">
        <Detail as="dt" className="text-ax-text-neutral-subtle">Har du sendt søknad?</Detail>
        <BodyShort as="dd" className="m-0">Nei, ikke ennå</BodyShort>
      </dl>
    );
  }
  return (
    <dl className="m-0 flex flex-col gap-2">
      {r.intervju && (
        <div>
          <Detail as="dt" className="text-ax-text-neutral-subtle">Fikk du intervju?</Detail>
          <BodyShort as="dd" className="m-0">{INTERVJU_TEKST[r.intervju]}</BodyShort>
        </div>
      )}
      {r.tilbakemelding && (
        <div>
          <Detail as="dt" className="text-ax-text-neutral-subtle">Tilbakemelding fra arbeidsgiver</Detail>
          <BodyShort as="dd" className="m-0">{r.tilbakemelding}</BodyShort>
        </div>
      )}
      {(justeringer.length > 0 || r.annet) && (
        <div>
          <Detail as="dt" className="text-ax-text-neutral-subtle">Vil gjøre annerledes neste gang</Detail>
          <BodyShort as="dd" className="m-0">{[...justeringer, r.annet].filter(Boolean).join(", ")}</BodyShort>
        </div>
      )}
    </dl>
  );
}

export function RefleksjonModal({ kort, startVerdi, onLagre, onClose }: { kort: AktivitetsKort; startVerdi?: Refleksjon; onLagre: (r: Refleksjon) => void; onClose: () => void }) {
  const [sendt, setSendt] = useState<"ja" | "nei" | undefined>(startVerdi?.sendt ?? (startVerdi || erAvslag(kort) ? "ja" : undefined));
  const [intervju, setIntervju] = useState<Intervju | undefined>(startVerdi?.intervju);
  const [tilbakemelding, setTilbakemelding] = useState(startVerdi?.tilbakemelding ?? "");
  const [justere, setJustere] = useState<JusteringId[]>(startVerdi?.justere ?? []);
  const [annet, setAnnet] = useState(startVerdi?.annet ?? "");
  const avslag = erAvslag(kort);

  const lagre = () =>
    onLagre(sendt === "nei" ? { sendt, justere: [], dato: new Date().toISOString() } : {
      sendt,
      intervju,
      tilbakemelding: tilbakemelding.trim() || undefined,
      justere,
      annet: annet.trim() || undefined,
      dato: new Date().toISOString(),
    });

  return (
    <Modal open onClose={onClose} header={{ heading: `Hvordan gikk det? ${kort.title}` }} width="medium">
      <Modal.Body className="flex flex-col gap-6">
        <BodyShort>Du velger selv hvor mye du svarer på. Veilederen din kan se svarene og bruker dem til å hjelpe deg.</BodyShort>
        <RadioGroup legend="Har du sendt søknad?" value={sendt ?? ""} onChange={(v: "ja" | "nei") => setSendt(v)}>
          <Radio value="ja">Ja</Radio>
          <Radio value="nei">Nei, ikke ennå</Radio>
        </RadioGroup>
        {sendt === "nei" && <BodyShort>Ingen stress. Du får spørsmålet igjen om du endrer svaret her når du har sendt den.</BodyShort>}
        {sendt === "ja" && (<>
        <RadioGroup legend="Fikk du intervju?" value={intervju ?? ""} onChange={(v: Intervju) => setIntervju(v)}>
          <Radio value="ja">Ja</Radio>
          <Radio value="nei">Nei</Radio>
          <Radio value="ikke-enda">Vet ikke ennå</Radio>
        </RadioGroup>
        {avslag && (
          <Textarea
            label="Fikk du noen tilbakemelding fra arbeidsgiveren?"
            description="Valgfritt. Skriv det du husker."
            value={tilbakemelding}
            onChange={(e) => setTilbakemelding(e.target.value)}
          />
        )}
        <CheckboxGroup legend="Er det noe du vil gjøre annerledes neste gang?" description="Velg så mange du vil." value={justere} onChange={(v: JusteringId[]) => setJustere(v)}>
          {JUSTERINGER.map((j) => <Checkbox key={j.id} value={j.id}>{j.tekst}</Checkbox>)}
        </CheckboxGroup>
        <Textarea label="Noe annet?" description="Valgfritt." value={annet} onChange={(e) => setAnnet(e.target.value)} />
        </>)}
      </Modal.Body>
      <Modal.Footer>
        <Button onClick={lagre} disabled={!sendt}>Lagre</Button>
        <Button variant="tertiary" onClick={onClose}>Avbryt</Button>
      </Modal.Footer>
    </Modal>
  );
}


// Åpner ikke en modal selv: modaler skal ikke nøstes, så siden lukker detaljmodalen og viser skjemaet.
export function RefleksjonIModal({ r, onSvar, onSeAlle }: { r?: Refleksjon; onSvar: () => void; onSeAlle: () => void }) {
  return (
    <section className="mt-6 border-t border-ax-border-neutral-subtle pt-4 flex flex-col gap-3" aria-label="Refleksjon">
      <Detail as="p" className="uppercase text-ax-text-neutral">Refleksjon</Detail>
      {r ? <Svar r={r} /> : <BodyShort>Hvordan gikk det? Tre korte spørsmål som hjelper deg å justere kursen.</BodyShort>}
      <div className="flex flex-wrap gap-2">
        <Button variant={r ? "tertiary" : "secondary"} size="small" onClick={onSvar}>{r ? "Endre svar" : "Svar på refleksjon"}</Button>
        <Button variant="tertiary" size="small" onClick={onSeAlle}>Se alle refleksjoner</Button>
      </div>
    </section>
  );
}
