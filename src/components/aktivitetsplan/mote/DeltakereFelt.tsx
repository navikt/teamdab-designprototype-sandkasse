"use client";

import { PlusIcon, TrashIcon } from "@navikt/aksel-icons";
import { BodyShort, Button, Fieldset, HGrid, LocalAlert, ReadMore, TextField, UNSAFE_Combobox as Combobox, VStack } from "@navikt/ds-react";
import { useEffect, useState } from "react";
import { VeilederVelger } from "./VeilederVelger";
import { finnVeileder } from "./veiledere";
import { DELTAKER_ROLLER, DeltakerRad, DeltakerRadFeil, EKSTRA_VEILEDER_PREFIKS, VEILEDER_RAD_ID, erVeilederRad, visningsNavn } from "./moteUtils";

interface Props {
  rader: DeltakerRad[];
  onChange: (rader: DeltakerRad[]) => void;
  brukerNavn: string;
  // Feil per rad-id, vist når skjemaet er forsøkt sendt.
  feil: Record<string, DeltakerRadFeil>;
}

const KOLONNER = { xs: 1, sm: "minmax(0, 1fr) minmax(0, 1fr) minmax(0, 0.2fr)" };

export const deltakerNavnId = (id: string) => `deltaker-navn-${id}`;
export const deltakerRolleId = (id: string) => `deltaker-rolle-${id}`;

export function DeltakereFelt({ rader, onChange, brukerNavn, feil }: Props) {
  const [fokus, setFokus] = useState<{ id: string }>();
  const [melding, setMelding] = useState("");

  // Fokus flyttes etter at den nye raden er rendret.
  useEffect(() => {
    if (!fokus) return;
    document.getElementById(fokus.id)?.focus();
  }, [fokus]);

  const leggTilVeileder = () => {
    const id = `${EKSTRA_VEILEDER_PREFIKS}${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    // Nye veiledere settes inn rett etter siste veilederrad, slik at veiledere alltid står samlet.
    const sisteVeileder = rader.reduce((sist, r, i) => (erVeilederRad(r.id) ? i : sist), -1);
    const nye = [...rader];
    nye.splice(sisteVeileder + 1, 0, { id, navn: "", roller: ["Veileder"] });
    onChange(nye);
    setFokus({ id: deltakerNavnId(id) });
    setMelding(`Veileder ${antallVeiledere + 1} lagt til`);
  };

  const leggTil = () => {
    // randomUUID finnes ikke i usikre kontekster (http over lokalnett, f.eks. mobiltesting).
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    onChange([...rader, { id, navn: "", roller: [] }]);
    setFokus({ id: deltakerNavnId(id) });
    setMelding(`Deltaker ${rader.length + 1 - antallVeiledere} lagt til`);
  };

  const slett = (indeks: number) => {
    const nyeRader = rader.filter((_, i) => i !== indeks);
    onChange(nyeRader);
    const fjernet = rader[indeks];
    // Fokus går til legg til-knappen for radtypen, uten å åpne andre velgere.
    setFokus({ id: erVeilederRad(fjernet.id)
      ? "veileder-legg-til"
      : "deltaker-legg-til" });
    setMelding(erVeilederRad(fjernet.id) ? `Veileder ${indeks + 1} fjernet` : `Deltaker ${indeks + 1 - antallVeiledere} fjernet`);
  };

  const antallVeiledere = rader.filter((r) => erVeilederRad(r.id)).length;
  const oppdater = (indeks: number, endring: Partial<DeltakerRad>) =>
    onChange(rader.map((r, i) => (i === indeks ? { ...r, ...endring } : r)));

  const veilederRader = rader.filter((r) => erVeilederRad(r.id));
  // Veiledere som allerede er valgt, for å skjule dem i de andre velgerne.
  const valgteIdenter = veilederRader.flatMap((r) => finnVeileder(r.navn, visningsNavn)?.ident ?? []);

  const lagRad = (rad: DeltakerRad) => {
    const i = rader.indexOf(rad);
    if (erVeilederRad(rad.id)) {
      const nummer = veilederRader.indexOf(rad) + 1;
      const egenIdent = finnVeileder(rad.navn, visningsNavn)?.ident;
      return (
        <HGrid key={rad.id} columns={KOLONNER} gap="space-16" align="start">
          <VeilederVelger
            id={deltakerNavnId(rad.id)}
            label={antallVeiledere > 1 ? `Veileder ${nummer}` : "Veileder"}
            utelukk={valgteIdenter.filter((ident) => ident !== egenIdent)}
            valgtNavn={rad.navn}
            onVelg={(navn) => oppdater(i, { navn })}
            feil={feil[rad.id]?.navn}
          />
          <div />
          {rad.id !== VEILEDER_RAD_ID && (
            <div className="sm:mt-8 h-8 flex items-center">
              <Button
                type="button"
                variant="tertiary"
                size="small"
                data-color="danger"
                icon={<TrashIcon aria-hidden />}
                aria-label={`Fjern veileder ${nummer}`}
                onClick={() => slett(i)}
              />
            </div>
          )}
        </HGrid>
      );
    }
    const nummer = i + 1 - antallVeiledere;
    return (
      <Fieldset key={rad.id} legend={`Deltaker ${nummer}`} hideLegend>
        <HGrid columns={KOLONNER} gap="space-16" align="start">
          <TextField
            id={deltakerNavnId(rad.id)}
            size="small"
            label={<BodyShort as="span">Deltakers navn</BodyShort>}
            description={<BodyShort as="span" size="small">Fornavn Etternavn</BodyShort>}
            value={rad.navn}
            onChange={(e) => oppdater(i, { navn: e.target.value })}
            error={feil[rad.id]?.navn}
          />
          <Combobox
            id={deltakerRolleId(rad.id)}
            size="small"
            label={<BodyShort as="span">Deltakers rolle</BodyShort>}
            description={<BodyShort as="span" size="small">Velg en eller flere</BodyShort>}
            isMultiSelect
            options={DELTAKER_ROLLER}
            selectedOptions={rad.roller}
            onToggleSelected={(valgt, erValgt) =>
              oppdater(i, {
                roller: DELTAKER_ROLLER.filter((r) => (r === valgt ? erValgt : rad.roller.includes(r))),
              })
            }
            error={feil[rad.id]?.rolle}
          />
          <div className="sm:mt-[54px]">
            <Button
              type="button"
              variant="tertiary"
              size="small"
              data-color="danger"
              icon={<TrashIcon aria-hidden />}
              aria-label={`Fjern deltaker ${nummer}`}
              onClick={() => slett(i)}
            />
          </div>
        </HGrid>
        {rad.roller.includes("Medisinsk behandler") && (
          <LocalAlert status="warning" size="small" as="div" className="mt-4">
            <LocalAlert.Header>
              <LocalAlert.Title as="div">Før du gjennomfører møtet</LocalAlert.Title>
            </LocalAlert.Header>
            <LocalAlert.Content>
              Kontroller at Nav har rettslig grunnlag for å involvere medisinsk behandler i oppfølgingen. Dersom brukeren ikke mottar en ytelse etter folketrygdloven, må du avklare grunnlaget før møtet avtales eller gjennomføres.
            </LocalAlert.Content>
          </LocalAlert>
        )}
      </Fieldset>
    );
  };

  return (
    <Fieldset legend="Deltakere">
      <VStack gap="space-16">
        <HGrid columns={KOLONNER} gap="space-16">
          <TextField size="small" label={<BodyShort as="span">Bruker</BodyShort>} value={visningsNavn(brukerNavn)} readOnly />
        </HGrid>

        {veilederRader.map(lagRad)}

        <div>
          <Button
            id="veileder-legg-til"
            type="button"
            size="small"
            variant="secondary"
            icon={<PlusIcon aria-hidden />}
            onClick={leggTilVeileder}
          >
            Legg til flere veiledere
          </Button>
        </div>

        {rader.filter((r) => !erVeilederRad(r.id)).map(lagRad)}

        <div>
          <Button
            id="deltaker-legg-til"
            type="button"
            size="small"
            variant="secondary"
            icon={<PlusIcon aria-hidden />}
            onClick={leggTil}
          >
            Legg til annen deltaker
          </Button>
        </div>
        <ReadMore header="Om tolk som deltaker" size="small">
          Du kan trygt legge til tolk. Navnet på tolk vises ikke for andre enn Nav.
        </ReadMore>
        <div className="sr-only" aria-live="polite" role="status">
          {melding}
        </div>
      </VStack>
    </Fieldset>
  );
}
