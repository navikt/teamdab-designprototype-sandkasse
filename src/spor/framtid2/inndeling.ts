import { AktivitetsKort } from "@/components/aktivitetsplan/types";
import { erLopende } from "@/components/bruker/sortering";
import { SOKNADER_KRAV_PER_UKE } from "./testdata";

export const SOKNAD_TYPER = ["Stilling", "Stilling fra Nav", "Jobbsøking"];
const NA_TERSKEL_DAGER = 5;

export const erSoknadsrelatert = (k: AktivitetsKort) => SOKNAD_TYPER.includes(k.type);
export const erSoknadskrav = (k: AktivitetsKort) => k.type === "Jobbsøking" && k.kolonne !== "fullfort" && k.kolonne !== "avbrutt";

function dagerTil(dato: string): number {
  const naa = new Date();
  naa.setHours(0, 0, 0, 0);
  const maal = new Date(dato);
  maal.setHours(0, 0, 0, 0);
  return Math.round((maal.getTime() - naa.getTime()) / 86_400_000);
}

export interface Inndeling {
  naa: AktivitetsKort[];
  pagar: AktivitetsKort[];
  kommende: AktivitetsKort[];
}

// Nå: avtalt eller planlagt de neste dagene. Pågår: det du har satt i gang eller som løper over tid.
// Kommende: planlagt senere. Søknader og avtalen om å søke ligger på egen side.
export function inndel(kort: AktivitetsKort[]): Inndeling {
  const aktive = kort.filter(
    (k) => (k.kolonne === "planlegger" || k.kolonne === "gjennomforer") && !erSoknadsrelatert(k),
  );
  const sorter = (a: AktivitetsKort, b: AktivitetsKort) =>
    (a.startDato ?? "9999").localeCompare(b.startDato ?? "9999");
  const erNaa = (k: AktivitetsKort) =>
    k.kolonne === "planlegger" && !erLopende(k) && dagerTil(k.startDato!) <= NA_TERSKEL_DAGER;
  return {
    naa: aktive.filter(erNaa).sort(sorter),
    pagar: aktive.filter((k) => k.kolonne === "gjennomforer" || (k.kolonne === "planlegger" && erLopende(k))).sort(sorter),
    kommende: aktive.filter((k) => k.kolonne === "planlegger" && !erNaa(k) && !erLopende(k)).sort(sorter),
  };
}

// Søknader sendt siste 7 dager. Forslag og avbrutte teller ikke.
export function soknaderSisteUke(kort: AktivitetsKort[]): AktivitetsKort[] {
  return kort.filter(
    (k) =>
      (k.type === "Stilling" || k.type === "Stilling fra Nav") &&
      k.kolonne !== "forslag" &&
      k.kolonne !== "avbrutt" &&
      k.startDato !== undefined &&
      dagerTil(k.startDato) >= -6 &&
      dagerTil(k.startDato) <= 0,
  );
}

export function kravStatus(kort: AktivitetsKort[]) {
  const antall = soknaderSisteUke(kort).length;
  return { antall, krav: SOKNADER_KRAV_PER_UKE, oppfylt: antall >= SOKNADER_KRAV_PER_UKE };
}
