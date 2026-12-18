"use client";

import { PlusIcon, TrashIcon } from "@navikt/aksel-icons";
import { ActionMenu, Button, Chips, ErrorMessage, Fieldset, LocalAlert, ReadMore, Table, Tag, TextField, VStack } from "@navikt/ds-react";
import { type ReactElement, useEffect, useRef, useState } from "react";
import type { DeltakerRolle } from "../types";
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

const ROLLER_FOR_NY_DELTAKER: DeltakerRolle[] = [...DELTAKER_ROLLER.filter((rolle) => rolle !== "Annet"), "Veileder", "Annet"];
const ROLLE_CHIPS = "min-h-(--ax-space-32) items-center";
const rolleTekst = (rolle: DeltakerRolle) => rolle === "Fadder/Mentor" ? "Mentor/Fadder" : rolle;

function RolleMeny({ knapp, roller, onVelg }: {
  knapp: ReactElement;
  roller: readonly DeltakerRolle[];
  onVelg: (rolle: DeltakerRolle) => void;
}) {
  return (
    <ActionMenu>
      <ActionMenu.Trigger>{knapp}</ActionMenu.Trigger>
      <ActionMenu.Content>
        <ActionMenu.Group label="Velg rolle">
          {roller.map((rolle) => (
            <ActionMenu.Item key={rolle} onSelect={() => onVelg(rolle)}>{rolleTekst(rolle)}</ActionMenu.Item>
          ))}
        </ActionMenu.Group>
      </ActionMenu.Content>
    </ActionMenu>
  );
}

function FastRolle({ rolle }: { rolle: "Bruker" | "Veileder" }) {
  return (
    <Tag variant="moderate" data-color="neutral" size="small" className="flex! rounded-full! px-(--ax-space-8)! [font:inherit]! tracking-[inherit]!">
      {rolle}
    </Tag>
  );
}

export const deltakerNavnId = (id: string) => `deltaker-navn-${id}`;
export const deltakerRolleId = (id: string) => `deltaker-rolle-${id}`;

export function DeltakereFelt({ rader, onChange, brukerNavn, feil }: Props) {
  const [fokus, setFokus] = useState<{ id: string }>();
  const [melding, setMelding] = useState("");
  const nesteRad = useRef(0);

  // Fokus flyttes etter at den nye raden er rendret.
  useEffect(() => {
    if (!fokus) return;
    document.getElementById(fokus.id)?.focus();
  }, [fokus]);

  const veilederRader = rader.filter((rad) => erVeilederRad(rad.id));
  const deltakerRader = rader.filter((rad) => !erVeilederRad(rad.id));
  const valgteIdenter = veilederRader.flatMap((rad) => finnVeileder(rad.navn, visningsNavn)?.ident ?? []);

  const leggTil = (rolle: DeltakerRolle) => {
    const erVeileder = rolle === "Veileder";
    const id = `${erVeileder ? EKSTRA_VEILEDER_PREFIKS : ""}ny-${++nesteRad.current}`;
    const nye = [...rader];
    nye.splice(erVeileder ? veilederRader.length : rader.length, 0, { id, navn: "", roller: [rolle] });
    // Menyen flytter fokus tilbake til knappen ved lukking. Fokuser den nye raden etterpå.
    setTimeout(() => {
      onChange(nye);
      setFokus({ id: deltakerNavnId(id) });
      setMelding(erVeileder
        ? `Veileder ${veilederRader.length + 1} lagt til`
        : `Deltaker ${deltakerRader.length + 1} lagt til som ${rolleTekst(rolle)}`);
    }, 0);
  };

  const oppdater = (id: string, endring: Partial<DeltakerRad>) =>
    onChange(rader.map((rad) => (rad.id === id ? { ...rad, ...endring } : rad)));

  const lagRad = (rad: DeltakerRad, indeks: number) => {
    const erVeileder = erVeilederRad(rad.id);
    const radnavn = `${erVeileder ? "Veileder" : "Deltaker"} ${indeks + 1}`;
    const radnavnLiten = radnavn.toLowerCase();
    const egenIdent = erVeileder ? finnVeileder(rad.navn, visningsNavn)?.ident : undefined;
    const navnId = deltakerNavnId(rad.id);
    const rolleId = deltakerRolleId(rad.id);
    const rolleFeil = feil[rad.id]?.rolle;
    const ledigeRoller = DELTAKER_ROLLER.filter((rolle) => !rad.roller.includes(rolle));
    const visVirksomhet = rad.roller.includes("Arbeidsgiver") || rad.roller.includes("Fadder/Mentor");

    return (
      <Table.Row key={rad.id} aria-label={radnavn} className="align-top">
        <Table.DataCell>
          {erVeileder ? (
            <VeilederVelger
              id={navnId}
              label={veilederRader.length > 1 ? radnavn : "Veileder"}
              utelukk={valgteIdenter.filter((ident) => ident !== egenIdent)}
              valgtNavn={rad.navn}
              onVelg={(navn) => oppdater(rad.id, { navn })}
              feil={feil[rad.id]?.navn}
            />
          ) : (
            <TextField
              id={navnId}
              size="small"
              label="Deltakers navn"
              hideLabel
              value={rad.navn}
              onChange={(e) => oppdater(rad.id, { navn: e.target.value })}
              error={feil[rad.id]?.navn}
            />
          )}
        </Table.DataCell>
        <Table.DataCell>
          <Chips size="small" className={ROLLE_CHIPS} aria-label={`Roller for ${radnavnLiten}`}>
            {erVeileder ? <FastRolle rolle="Veileder" /> : []}
            {DELTAKER_ROLLER.filter((rolle) => rad.roller.includes(rolle)).map((rolle) => (
              <Chips.Removable
                key={rolle}
                onDelete={() => {
                  oppdater(rad.id, { roller: rad.roller.filter((valgt) => valgt !== rolle) });
                  setFokus({ id: rolleId });
                  setMelding(`${rolleTekst(rolle)} fjernet fra ${radnavnLiten}`);
                }}
              >
                {rolleTekst(rolle)}
              </Chips.Removable>
            ))}
            <RolleMeny
              roller={ledigeRoller}
              onVelg={(rolle) => {
                oppdater(rad.id, { roller: [...rad.roller, rolle] });
                if (ledigeRoller.length === 1) setTimeout(() => document.getElementById(navnId)?.focus(), 0);
                setMelding(`${rolleTekst(rolle)} lagt til for ${radnavnLiten}`);
              }}
              knapp={
                <Button
                  id={rolleId}
                  type="button"
                  variant="tertiary"
                  size="small"
                  disabled={ledigeRoller.length === 0}
                  icon={<PlusIcon aria-hidden />}
                  aria-label={`Legg til rolle for ${radnavnLiten}`}
                  aria-describedby={rolleFeil ? `${rolleId}-feil` : undefined}
                />
              }
            />
          </Chips>
          {rolleFeil && <ErrorMessage id={`${rolleId}-feil`} size="small">{rolleFeil}</ErrorMessage>}
          {visVirksomhet && (
            <TextField
              className="mt-2"
              size="small"
              label={
                <>
                  Virksomhet <span className="font-normal">(Navn eller org.nummer)</span>{" "}
                  <span className="sr-only">for {radnavnLiten}</span>
                </>
              }
              onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }}
            />
          )}
        </Table.DataCell>
        <Table.DataCell align="right">
          {rad.id !== VEILEDER_RAD_ID && (
            <Button
              type="button"
              variant="tertiary"
              size="small"
              data-color="danger"
              icon={<TrashIcon aria-hidden />}
              aria-label={`Fjern ${radnavnLiten}`}
              onClick={() => {
                onChange(rader.filter(({ id }) => id !== rad.id));
                setFokus({ id: "deltaker-legg-til" });
                setMelding(`${radnavn} fjernet`);
              }}
            />
          )}
        </Table.DataCell>
      </Table.Row>
    );
  };

  return (
    <Fieldset legend="Deltakere">
      <VStack gap="space-16">
        <Table zebraStripes aria-label="Deltakere" className="table-fixed">
          <Table.Header>
            <Table.Row>
              <Table.HeaderCell scope="col" className="w-[40%]">Navn</Table.HeaderCell>
              <Table.HeaderCell scope="col">Roller</Table.HeaderCell>
              <Table.HeaderCell scope="col" className="w-12">
                <span className="sr-only">Handlinger</span>
              </Table.HeaderCell>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            <Table.Row className="align-top">
              <Table.DataCell>
                <TextField size="small" label="Bruker" hideLabel value={visningsNavn(brukerNavn)} readOnly />
              </Table.DataCell>
              <Table.DataCell>
                <Chips size="small" className={ROLLE_CHIPS} aria-label="Roller for bruker">
                  <FastRolle rolle="Bruker" />
                </Chips>
              </Table.DataCell>
              <Table.DataCell />
            </Table.Row>
            {veilederRader.map(lagRad)}
            {deltakerRader.map(lagRad)}
          </Table.Body>
        </Table>
        {rader.some((rad) => rad.roller.includes("Medisinsk behandler")) && (
          <LocalAlert status="warning" size="small" as="div">
            <LocalAlert.Header>
              <LocalAlert.Title as="div">Før du gjennomfører møtet</LocalAlert.Title>
            </LocalAlert.Header>
            <LocalAlert.Content>
              Kontroller at Nav har rettslig grunnlag for å involvere medisinsk behandler i oppfølgingen. Dersom brukeren ikke mottar en ytelse etter folketrygdloven, må du avklare grunnlaget før møtet avtales eller gjennomføres.
            </LocalAlert.Content>
          </LocalAlert>
        )}
        <div>
          <RolleMeny
            roller={ROLLER_FOR_NY_DELTAKER}
            onVelg={leggTil}
            knapp={
              <Button id="deltaker-legg-til" type="button" size="small" variant="secondary" icon={<PlusIcon aria-hidden />}>
                Legg til deltaker
              </Button>
            }
          />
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
