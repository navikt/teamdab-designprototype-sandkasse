"use client";

import { useState } from "react";
import { Button, Modal, TextField, Textarea } from "@navikt/ds-react";
import { AktivitetsKort } from "../types";
import { TidsplanFelter, TidsplanVerdier, validerTidsplan } from "../TidsplanFelter";
import { EgenaktivitetModal } from "./EgenaktivitetModal";

interface Props {
  kort: AktivitetsKort;
  onLagre: (oppdatertKort: AktivitetsKort) => void;
  onClose: () => void;
  visTidsplan?: boolean;
  opprett?: boolean;
  erVeileder?: boolean;
}

function erIsoDato(dato: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dato)) return false;
  const [aar, maaned, dag] = dato.split("-").map(Number);
  const parsed = new Date(aar, maaned - 1, dag);
  return parsed.getFullYear() === aar && parsed.getMonth() === maaned - 1 && parsed.getDate() === dag;
}

export function RedigerAktivitetModal(props: Props) {
  if (props.visTidsplan && props.kort.type === "Jobbrettet egenaktivitet") {
    return <EgenaktivitetModal {...props} />;
  }
  return <GenerellAktivitetModal {...props} />;
}

function GenerellAktivitetModal({ kort, onLagre, onClose, visTidsplan = false }: Props) {
  const [tittel, setTittel] = useState(kort.title);
  const [startDato, setStartDato] = useState(kort.startDato ?? "");
  const [sluttDato, setSluttDato] = useState(kort.sluttDato ?? "");
  const [klokkeslett, setKlokkeslett] = useState(kort.klokkeslett ?? "");
  const [frist, setFrist] = useState(kort.frist ?? "");
  const [mal, setMal] = useState(kort.mal ?? "");
  const [huskeliste, setHuskeliste] = useState(kort.huskeliste ?? "");
  const [beskrivelse, setBeskrivelse] = useState(kort.beskrivelse ?? "");
  const [lenke, setLenke] = useState(kort.lenke ?? "");
  const [tidsplan, setTidsplan] = useState<TidsplanVerdier>({
    ukedager: kort.ukedager ?? [],
    klokkeslett: kort.klokkeslett ?? "",
    sluttKlokkeslett: kort.sluttKlokkeslett ?? "",
  });
  const [visValideringsfeil, setVisValideringsfeil] = useState(false);

  const erMoteMedNav = kort.type === "Møte med Nav";
  const erStillingFraNav = kort.type === "Stilling fra Nav";
  const erStilling = kort.type === "Stilling";

  const tidsplanFeil = visTidsplan ? validerTidsplan(tidsplan) : {};
  const startDatoNormalisert = startDato.trim();
  const sluttDatoNormalisert = sluttDato.trim();
  const startDatoKreves = Boolean(tidsplan.ukedager.length || tidsplan.klokkeslett || tidsplan.sluttKlokkeslett || sluttDatoNormalisert);
  const datoerGyldige =
    (!startDatoNormalisert || erIsoDato(startDatoNormalisert)) &&
    (!sluttDatoNormalisert || erIsoDato(sluttDatoNormalisert));
  const valideringsfeil = {
    startDato: visTidsplan
      ? startDatoKreves && !startDatoNormalisert
        ? "Oppgi startdato."
        : startDatoNormalisert && !erIsoDato(startDatoNormalisert)
          ? "Oppgi dato på formatet ÅÅÅÅ-MM-DD."
          : undefined
      : undefined,
    sluttDato: visTidsplan
      ? sluttDatoNormalisert && !erIsoDato(sluttDatoNormalisert)
        ? "Oppgi dato på formatet ÅÅÅÅ-MM-DD."
        : startDatoNormalisert &&
            sluttDatoNormalisert &&
            datoerGyldige &&
            sluttDatoNormalisert < startDatoNormalisert
          ? "Sluttdato kan ikke være før startdato."
          : undefined
      : undefined,
    tidsplan: Object.keys(tidsplanFeil).length > 0,
  };
  const harValideringsfeil = Boolean(
    valideringsfeil.startDato ||
      valideringsfeil.sluttDato ||
      valideringsfeil.tidsplan,
  );

  const lagre = () => {
    if (visTidsplan) setVisValideringsfeil(true);
    if (harValideringsfeil) return;

    onLagre({
      ...kort,
      title: tittel.trim() || kort.title,
      startDato: startDato.trim() || undefined,
      sluttDato: sluttDato.trim() || undefined,
      klokkeslett: klokkeslett.trim() || undefined,
      frist: frist.trim() || undefined,
      mal: mal.trim() || undefined,
      huskeliste: huskeliste.trim() || undefined,
      beskrivelse: beskrivelse.trim() || undefined,
      lenke: lenke.trim() || undefined,
      ...(visTidsplan
        ? {
            ukedager: tidsplan.ukedager.length ? tidsplan.ukedager : undefined,
            klokkeslett: tidsplan.klokkeslett.trim() || undefined,
            sluttKlokkeslett: tidsplan.sluttKlokkeslett.trim() || undefined,
          }
        : {}),
    });
  };

  return (
    <Modal open onClose={onClose} closeOnBackdropClick header={{ heading: "Endre på aktiviteten" }} width="medium">
      <Modal.Body className="flex flex-col gap-4">
        <TextField
          label="Tittel"
          value={tittel}
          onChange={(e) => setTittel(e.target.value)}
        />

        {visTidsplan ? (
          <>
            <div className="flex gap-4">
              <TextField
                label="Fra"
                description="Format: ÅÅÅÅ-MM-DD"
                value={startDato}
                onChange={(e) => setStartDato(e.target.value)}
                error={visValideringsfeil ? valideringsfeil.startDato : undefined}
              />
              <TextField
                label="Til"
                description="Format: ÅÅÅÅ-MM-DD"
                value={sluttDato}
                onChange={(e) => setSluttDato(e.target.value)}
                error={visValideringsfeil ? valideringsfeil.sluttDato : undefined}
              />
            </div>
            <TidsplanFelter
              verdi={tidsplan}
              onChange={setTidsplan}
              visFeil={visValideringsfeil}
            />
          </>
        ) : erMoteMedNav ? (
          <div className="flex gap-4">
            <TextField
              label="Dato"
              description="Format: ÅÅÅÅ-MM-DD"
              value={startDato}
              onChange={(e) => setStartDato(e.target.value)}
            />
            <TextField label="Klokkeslett" type="time" value={klokkeslett} onChange={(e) => setKlokkeslett(e.target.value)} />
          </div>
        ) : erStillingFraNav ? (
          <TextField label="Frist" value={frist} onChange={(e) => setFrist(e.target.value)} />
        ) : erStilling ? (
          <div className="flex gap-4">
            <TextField
              label="Fra"
              description="Format: ÅÅÅÅ-MM-DD"
              value={startDato}
              onChange={(e) => setStartDato(e.target.value)}
            />
            <TextField label="Frist" value={frist} onChange={(e) => setFrist(e.target.value)} />
          </div>
        ) : (
          <div className="flex gap-4">
            <TextField
              label="Fra"
              description="Format: ÅÅÅÅ-MM-DD"
              value={startDato}
              onChange={(e) => setStartDato(e.target.value)}
              error={visValideringsfeil ? valideringsfeil.startDato : undefined}
            />
            <TextField
              label="Til"
              description="Format: ÅÅÅÅ-MM-DD"
              value={sluttDato}
              onChange={(e) => setSluttDato(e.target.value)}
              error={visValideringsfeil ? valideringsfeil.sluttDato : undefined}
            />
          </div>
        )}

        <Textarea label="Mål med aktiviteten" value={mal} onChange={(e) => setMal(e.target.value)} />
        <Textarea label="Min huskeliste" value={huskeliste} onChange={(e) => setHuskeliste(e.target.value)} />
        <Textarea label="Beskrivelse" value={beskrivelse} onChange={(e) => setBeskrivelse(e.target.value)} />
        <TextField label="Lenke" value={lenke} onChange={(e) => setLenke(e.target.value)} />

        <div className="flex gap-2 pt-2">
          <Button variant="primary" onClick={lagre}>Lagre</Button>
          <Button variant="secondary" onClick={onClose}>Avbryt</Button>
        </div>
      </Modal.Body>
    </Modal>
  );
}
