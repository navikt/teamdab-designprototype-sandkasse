"use client";

import { Dispatch, SetStateAction } from "react";
import { AktivitetsKort } from "@/components/aktivitetsplan/types";
import { lagringsNokkel } from "@/demo/oppsett";
import { useLagretTilstand } from "@/demo/useLagretTilstand";
import { useOppsett } from "@/demo/useOppsett";

export type Intervju = "ja" | "nei" | "ikke-enda";

export const JUSTERINGER = [
  { id: "cv", tekst: "Oppdatere CV" },
  { id: "soknadstekst", tekst: "Skrive bedre søknadstekst" },
  { id: "intervju", tekst: "Øve på intervju" },
  { id: "stillingstype", tekst: "Søke på andre typer stillinger" },
  { id: "kompetanse", tekst: "Få fram kompetansen min tydeligere" },
  { id: "ingen", tekst: "Jeg tror ikke jeg trenger å endre noe" },
] as const;

export type JusteringId = (typeof JUSTERINGER)[number]["id"];

export interface Refleksjon {
  sendt?: "ja" | "nei";
  intervju?: Intervju;
  tilbakemelding?: string;
  justere: JusteringId[];
  annet?: string;
  dato: string;
}

export type Refleksjoner = Record<string, Refleksjon>;

function isoDagerSiden(dager: number): string {
  const d = new Date();
  d.setDate(d.getDate() - dager);
  return d.toISOString();
}

// To avslag uten intervju med samme ønske om å justere CV: nok til at veileder ser et mønster.
function startData(): Refleksjoner {
  return {
    "f2-s3": {
      intervju: "nei",
      tilbakemelding: "Fikk ingen tilbakemelding.",
      justere: ["cv", "kompetanse"],
      dato: isoDagerSiden(6),
    },
    "f2-s4": {
      intervju: "nei",
      tilbakemelding: "Arbeidsgiver skrev at de ønsket noen med lederutdanning.",
      justere: ["cv", "stillingstype"],
      dato: isoDagerSiden(12),
    },
  };
}

export function useRefleksjoner(): { refleksjoner: Refleksjoner; setRefleksjoner: Dispatch<SetStateAction<Refleksjoner>> } {
  const oppsett = useOppsett();
  const [refleksjoner, setRefleksjoner] = useLagretTilstand<Refleksjoner>(
    lagringsNokkel(oppsett, "refleksjoner"),
    () => (oppsett.scenario === "aktiviteter" ? startData() : {}),
  );
  return { refleksjoner, setRefleksjoner };
}

export function erAvslag(k: AktivitetsKort): boolean {
  return k.tags.includes("ikke-fatt-jobben");
}

// Søknader brukeren kan reflektere over: sendt av brukeren, ikke forslag og ikke fått jobben.
export function reflekterbare(kort: AktivitetsKort[]): AktivitetsKort[] {
  return kort.filter(
    (k) => (k.type === "Stilling" || k.type === "Stilling fra Nav") && k.kolonne !== "forslag" && k.kolonne !== "avbrutt" && !k.tags.includes("fatt-jobben"),
  );
}

export function ubesvarte(kort: AktivitetsKort[], r: Refleksjoner): AktivitetsKort[] {
  return reflekterbare(kort).filter((k) => !r[k.id]);
}

const MAANEDER = ["jan", "feb", "mar", "apr", "mai", "jun", "jul", "aug", "sep", "okt", "nov", "des"];

function fristDato(frist?: string): Date | null {
  const m = frist?.match(/^(\d{1,2})\. (\w{3}) (\d{4})$/);
  if (!m) return null;
  const mnd = MAANEDER.indexOf(m[2]);
  return mnd < 0 ? null : new Date(Number(m[3]), mnd, Number(m[1]));
}

// Brukeren spørres når et avslag er kommet, eller når søknadsfristen er passert med mer enn en uke.
export function skalSpørres(k: AktivitetsKort, idag = new Date()): boolean {
  if (erAvslag(k)) return true;
  const frist = fristDato(k.frist);
  return !!frist && (idag.getTime() - frist.getTime()) / 86_400_000 > 7;
}

// Avslag er der det er mest å lære, så de kommer først.
export function sorterUbesvarte(liste: AktivitetsKort[]): AktivitetsKort[] {
  return [...liste].sort((a, b) => Number(erAvslag(b)) - Number(erAvslag(a)));
}

export interface Hint {
  overskrift: string;
  tekst: string;
}

// Hint til veileder. Bare det svarene faktisk viser, formulert som noe å snakke om og ikke som en konklusjon.
export function lagHint(kort: AktivitetsKort[], r: Refleksjoner): Hint[] {
  const besvarte = reflekterbare(kort).filter((k) => r[k.id]);
  const avslag = besvarte.filter(erAvslag);
  const hint: Hint[] = [];

  const utenIntervju = avslag.filter((k) => r[k.id].intervju === "nei");
  if (utenIntervju.length >= 2) {
    hint.push({
      overskrift: `${utenIntervju.length} avslag uten intervju`,
      tekst: "Kan tyde på at CV eller stillingsvalg ikke treffer. Snakk om hva brukeren søker på og hvordan kompetansen kommer fram.",
    });
  }

  const medIntervjuUtenJobb = avslag.filter((k) => r[k.id].intervju === "ja");
  if (medIntervjuUtenJobb.length >= 1) {
    hint.push({
      overskrift: `${medIntervjuUtenJobb.length} avslag etter intervju`,
      tekst: "Brukeren kommer til intervju, men får ikke jobben. Tilby intervjutrening eller en gjennomgang av hvordan intervjuene gikk.",
    });
  }

  const telling = new Map<JusteringId, number>();
  for (const k of besvarte) for (const j of r[k.id].justere) if (j !== "ingen") telling.set(j, (telling.get(j) ?? 0) + 1);
  const topp = [...telling.entries()].sort((a, b) => b[1] - a[1])[0];
  if (topp && topp[1] >= 2) {
    const tekst = JUSTERINGER.find((j) => j.id === topp[0])!.tekst.toLowerCase();
    hint.push({ overskrift: `Brukeren peker selv på: ${tekst}`, tekst: `Nevnt i ${topp[1]} refleksjoner.` });
  }

  return hint;
}
