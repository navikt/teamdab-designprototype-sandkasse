import { AktivitetsKort } from "./types";

const MANEDER = ["jan", "feb", "mar", "apr", "mai", "jun", "jul", "aug", "sep", "okt", "nov", "des"];

export interface DatoLinje {
  label: string;
  verdi: string;
}

function formatDato(iso: string): string {
  const [aar, maaned, dag] = iso.split("-").map(Number);
  const d = new Date(aar, maaned - 1, dag);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(iso) ||
    d.getFullYear() !== aar ||
    d.getMonth() !== maaned - 1 ||
    d.getDate() !== dag
  ) {
    return iso;
  }
  return `${d.getDate()}. ${MANEDER[d.getMonth()]} ${d.getFullYear()}`;
}

const UKEDAGER: Record<number, string> = {
  1: "Mandag",
  2: "Tirsdag",
  3: "Onsdag",
  4: "Torsdag",
  5: "Fredag",
  6: "Lørdag",
  7: "Søndag",
};

// Datovisning følger faste regler per aktivitetstype:
// - "Møte med Nav": ett tidspunkt (dato + klokkeslett), ikke en periode.
// - "Stilling fra Nav": kun søknadsfrist.
// - "Stilling": startdato (Fra) i tillegg til søknadsfrist.
// - Alle andre: periode med Fra/Til.
export function getDatoLinjer(kort: AktivitetsKort): DatoLinje[] {
  if (kort.type === "Møte med Nav") {
    const linjer: DatoLinje[] = [];
    if (kort.startDato) linjer.push({ label: "Dato", verdi: formatDato(kort.startDato) });
    if (kort.klokkeslett) linjer.push({ label: "Kl.", verdi: kort.klokkeslett });
    return linjer;
  }

  if (kort.type === "Stilling fra Nav") {
    return kort.frist ? [{ label: "Frist", verdi: kort.frist }] : [];
  }

  if (kort.type === "Stilling") {
    const linjer: DatoLinje[] = [];
    if (kort.startDato) linjer.push({ label: "Fra", verdi: formatDato(kort.startDato) });
    if (kort.frist) linjer.push({ label: "Frist", verdi: kort.frist });
    return linjer;
  }

  // Som i prod vises kun «Fra» når «Jobb jeg har nå» ikke har sluttdato.
  if (kort.startDato && kort.type === "Jobb jeg har nå" && !kort.sluttDato) {
    const linjer = [{ label: "Fra", verdi: formatDato(kort.startDato) }];
    return leggTilTidsplanLinjer(linjer, kort);
  }

  let linjer: DatoLinje[] = [];
  if (kort.startDato) {
    linjer = [
      { label: "Fra", verdi: formatDato(kort.startDato) },
      ...(
        kort.sluttDato
          ? [{ label: "Til", verdi: formatDato(kort.sluttDato) }]
          : kort.ukedager?.length
            ? []
            : [{ label: "Til", verdi: formatDato(kort.startDato) }]
      ),
    ];
  } else if (kort.dateRange) {
    // Fallback for aktiviteter lagt til via "Ny aktivitet"-modalen, som kun har fritekst i dateRange.
    linjer = [{ label: "Tidspunkt", verdi: kort.dateRange }];
  }

  return leggTilTidsplanLinjer(linjer, kort);
}

function leggTilTidsplanLinjer(linjer: DatoLinje[], kort: AktivitetsKort): DatoLinje[] {
  const ukedager = kort.ukedager
    ?.filter((dag) => UKEDAGER[dag])
    .sort((a, b) => a - b)
    .map((dag) => UKEDAGER[dag]);
  if (ukedager?.length) linjer.push({ label: "Ukedager", verdi: ukedager.join(", ") });
  if (kort.klokkeslett) linjer.push({ label: "Kl.", verdi: kort.klokkeslett });
  if (kort.sluttKlokkeslett) linjer.push({ label: "Til kl.", verdi: kort.sluttKlokkeslett });
  return linjer;
}

export function getDatoTekst(kort: AktivitetsKort): string | undefined {
  const linjer = getDatoLinjer(kort);
  if (linjer.length === 0) return undefined;
  return linjer.map((l) => `${l.label} ${l.verdi}`).join(" · ");
}
