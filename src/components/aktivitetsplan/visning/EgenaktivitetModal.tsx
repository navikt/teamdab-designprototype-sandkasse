"use client";

import { BodyLong, Button, DatePicker, ErrorSummary, Heading, Modal, Select, Textarea, TextField, useDatepicker } from "@navikt/ds-react";
import { useId, useRef, useState, type FormEvent } from "react";
import { fraIsoDato, tilIsoDato } from "../mote/moteUtils";
import { TidsplanFelter, validerTidsplan } from "../TidsplanFelter";
import type { AktivitetsKort } from "../types";

interface Props {
  kort: AktivitetsKort;
  opprett?: boolean;
  erVeileder?: boolean;
  onLagre: (kort: AktivitetsKort) => void;
  onClose: () => void;
}

const TOMME_FELT = { title: "", mal: "", beskrivelse: "", huskeliste: "", lenke: "" };
const CV_MAL = {
  ...TOMME_FELT,
  title: "Oppdater CV-en og jobbønsker",
  mal: "Tydeliggjøre arbeidserfaring og jobbønsker slik at Nav kan bidra til å hjelpe deg ut i jobb",
  beskrivelse: "Når du registrerer CV-en din og jobbønskene dine, kan Nav følge deg opp på en bedre måte. CV-en gir oss nyttig informasjon om din kompetanse og dine jobbønsker. Etter avtale med deg, videreformidler Nav relevant informasjon til aktuelle arbeidsgivere og bemanningsbransjen for å hjelpe deg ut i jobb.",
  lenke: "https://www.nav.no/min-cv",
};

export function EgenaktivitetModal({ kort, opprett = false, erVeileder = false, onLagre, onClose }: Props) {
  const id = useId();
  const feilRef = useRef<HTMLDivElement>(null);
  const [sendt, setSendt] = useState(false);
  const [malvalg, setMalvalg] = useState("ingen");
  const [felter, setFelter] = useState({
    title: kort.title,
    mal: kort.mal ?? "",
    beskrivelse: kort.beskrivelse ?? "",
    huskeliste: kort.huskeliste ?? "",
    lenke: kort.lenke ?? "",
  });
  const [tidsplan, setTidsplan] = useState({
    ukedager: kort.ukedager ?? [],
    klokkeslett: kort.klokkeslett ?? "",
    sluttKlokkeslett: kort.sluttKlokkeslett ?? "",
  });
  const fra = useDatepicker({ defaultSelected: kort.startDato ? fraIsoDato(kort.startDato) : undefined, required: true });
  const til = useDatepicker({
    defaultSelected: kort.sluttDato ? fraIsoDato(kort.sluttDato) : undefined,
    fromDate: fra.selectedDay,
  });
  const startDato = fra.selectedDay ? tilIsoDato(fra.selectedDay) : undefined;
  const sluttDato = til.selectedDay ? tilIsoDato(til.selectedDay) : undefined;
  const feilFra = startDato ? undefined : fra.inputProps.value ? "Oppgi en gyldig fra-dato." : "Fyll ut fra dato.";
  const feilTil = sluttDato && startDato && sluttDato < startDato ? "Til dato kan ikke være før fra dato."
    : !sluttDato && til.inputProps.value ? "Oppgi en gyldig til-dato." : undefined;
  const feilNavn = !felter.title.trim() ? "Fyll ut navn på aktiviteten." : undefined;
  const tidsfeil = validerTidsplan(tidsplan);
  const feil = [
    [`${id}-navn`, feilNavn], [`${id}-fra`, feilFra], [`${id}-til`, feilTil],
    ["tidsplan-start", tidsfeil.klokkeslett], ["tidsplan-slutt", tidsfeil.sluttKlokkeslett],
  ].filter(([, melding]) => melding);
  const lagretFra = kort.startDato ? fraIsoDato(kort.startDato).toLocaleDateString("nb-NO") : "";
  const lagretTil = kort.sluttDato ? fraIsoDato(kort.sluttDato).toLocaleDateString("nb-NO") : "";
  const erEndret =
    Object.entries(felter).some(([felt, verdi]) => verdi !== (kort[felt as keyof typeof felter] ?? "")) ||
    (startDato ? startDato !== kort.startDato : String(fra.inputProps.value ?? "") !== lagretFra) ||
    (sluttDato ? sluttDato !== kort.sluttDato : String(til.inputProps.value ?? "") !== lagretTil) ||
    tidsplan.ukedager.join(",") !== (kort.ukedager ?? []).join(",") ||
    tidsplan.klokkeslett !== (kort.klokkeslett ?? "") || tidsplan.sluttKlokkeslett !== (kort.sluttKlokkeslett ?? "");

  const lagre = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSendt(true);
    if (feil.length || !startDato) {
      requestAnimationFrame(() => feilRef.current?.focus());
      return;
    }
    onLagre({
      ...kort,
      title: felter.title.trim(),
      startDato, sluttDato,
      mal: felter.mal.trim() || undefined,
      beskrivelse: felter.beskrivelse.trim() || undefined,
      huskeliste: felter.huskeliste.trim() || undefined,
      lenke: felter.lenke.trim() || undefined,
      ukedager: tidsplan.ukedager.length ? tidsplan.ukedager : undefined,
      klokkeslett: tidsplan.klokkeslett || undefined,
      sluttKlokkeslett: tidsplan.sluttKlokkeslett || undefined,
    });
  };

  return (
    <Modal open onClose={onClose} onBeforeClose={() => !erEndret || window.confirm("Alle endringer blir borte hvis du ikke lagrer. Er du sikker på at du vil lukke siden?")} aria-labelledby={`${id}-overskrift`} className="min-[992px]:w-[40rem]">
      <Modal.Header closeButton>
        <Heading id={`${id}-overskrift`} size="large">{opprett ? "Jobbrettet egenaktivitet" : "Endre aktivitet"}</Heading>
      </Modal.Header>
      <Modal.Body>
        <article className="mx-auto max-w-2xl">
          <form autoComplete="off" noValidate onSubmit={lagre} className="space-y-8">
            <section className="mb-8 mt-4">
              <BodyLong>Her kan du eller veilederen din legge inn aktiviteter som hjelper deg når du skal komme i arbeid. Eksempler kan være å registrere deg hos bemannings- og rekrutteringsbyråer, jobbe godt med CV-en, eller lage oversikt over personer som kan være nyttig å kontakte når du er på jakt etter jobb.</BodyLong>
            </section>
            {opprett && erVeileder && (
              <Select label="Ferdig utfylt aktivitet" value={malvalg} onChange={(e) => {
                const valg = e.target.value;
                setMalvalg(valg);
                setFelter(valg === "cv" ? CV_MAL : TOMME_FELT);
                const iDag = new Date();
                const omAtteDager = new Date(iDag);
                omAtteDager.setDate(iDag.getDate() + 8);
                fra.setSelected(valg === "cv" ? iDag : undefined);
                til.setSelected(valg === "cv" ? omAtteDager : undefined);
              }}>
                <option value="ingen">Ingen ferdig utfylt aktivitet valgt</option>
                <option value="cv">{CV_MAL.title}</option>
              </Select>
            )}
            <TextField id={`${id}-navn`} label="Navn på aktiviteten (obligatorisk)" disabled={kort.avtalt} maxLength={100} value={felter.title} onChange={(e) => setFelter({ ...felter, title: e.target.value })} error={sendt ? feilNavn : undefined} />
            <div className="grid gap-4 min-[400px]:grid-cols-2">
              <DatePicker {...fra.datepickerProps}>
                <DatePicker.Input {...fra.inputProps} id={`${id}-fra`} disabled={kort.avtalt} label="Fra dato (obligatorisk)" error={sendt ? feilFra : undefined} />
              </DatePicker>
              <DatePicker {...til.datepickerProps}>
                <DatePicker.Input {...til.inputProps} id={`${id}-til`} label="Til dato (valgfri)" error={sendt ? feilTil : undefined} />
              </DatePicker>
            </div>
            <TidsplanFelter verdi={tidsplan} onChange={setTidsplan} visFeil={sendt} disabled={kort.avtalt} />
            <TextField label="Mål med aktiviteten (valgfri)" disabled={kort.avtalt} maxLength={255} value={felter.mal} onChange={(e) => setFelter({ ...felter, mal: e.target.value })} />
            <Textarea label="Kort beskrivelse av aktiviteten (valgfri)" disabled={kort.avtalt} maxLength={5000} value={felter.beskrivelse} onChange={(e) => setFelter({ ...felter, beskrivelse: e.target.value })} />
            <TextField label="Min huskeliste for denne aktiviteten (valgfri)" disabled={kort.avtalt} maxLength={255} value={felter.huskeliste} onChange={(e) => setFelter({ ...felter, huskeliste: e.target.value })} />
            <TextField label="Lenke til en aktuell nettside (valgfri)" disabled={kort.avtalt} maxLength={2000} value={felter.lenke} onChange={(e) => setFelter({ ...felter, lenke: e.target.value })} />
            {sendt && feil.length > 0 && (
              <ErrorSummary ref={feilRef} heading="Du må rette disse feilene før du kan lagre">
                {feil.map(([felt, melding]) => <ErrorSummary.Item key={felt} href={`#${felt}`}>{melding}</ErrorSummary.Item>)}
              </ErrorSummary>
            )}
            <Button className="mt-4" type="submit">Lagre</Button>
          </form>
        </article>
      </Modal.Body>
    </Modal>
  );
}
