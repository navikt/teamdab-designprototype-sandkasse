import { AktivitetsKort } from "@/components/aktivitetsplan/types";
import { lagInitialKort } from "@/components/aktivitetsplan/initialData";

export const SOKNADER_KRAV_PER_UKE = 3;

function isoDagerSiden(dager: number): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - dager);
  return d.toISOString().slice(0, 10);
}

const MAANEDER = ["jan", "feb", "mar", "apr", "mai", "jun", "jul", "aug", "sep", "okt", "nov", "des"];

function fristTekst(dagerSiden: number): string {
  const d = new Date();
  d.setDate(d.getDate() - dagerSiden);
  return `${d.getDate()}. ${MAANEDER[d.getMonth()]} ${d.getFullYear()}`;
}

// Bygger på Framtids testdata. Møter med Nav merkes som avtalt, og jobbsøknadene og avtalen
// om å søke jobber legges til, slik at undersiden «Jobbsøknader» har noe å vise.
export function lagFramtid2Kort(): AktivitetsKort[] {
  const grunn = lagInitialKort().map((k) =>
    k.type === "Møte med Nav" && !k.tags.includes("avtalt-med-nav")
      ? { ...k, tags: [...k.tags, "avtalt-med-nav" as const] }
      : k,
  );

  const soknader: AktivitetsKort[] = [
    {
      id: "f2-krav",
      kolonne: "gjennomforer",
      type: "Jobbsøking",
      title: "Søke på 3 jobber i uka",
      lopende: true,
      tags: ["avtalt-med-nav"],
      beskrivelse: "Du har avtalt med Nav at du søker på 3 jobber hver uke.",
    },
    {
      id: "f2-s1",
      kolonne: "gjennomforer",
      type: "Stilling",
      title: "Elektriker",
      startDato: isoDagerSiden(1),
      tags: ["sendt-soknad"],
      arbeidsgiver: "Arbeidsgiver",
      frist: fristTekst(10),
    },
    {
      id: "f2-s2",
      kolonne: "gjennomforer",
      type: "Stilling",
      title: "Servicetekniker",
      startDato: isoDagerSiden(3),
      tags: ["skal-pa-intervju"],
      arbeidsgiver: "Arbeidsgiver",
      frist: fristTekst(9),
    },
    {
      id: "f2-s3",
      kolonne: "fullfort",
      type: "Stilling",
      title: "Lagerleder",
      startDato: isoDagerSiden(12),
      sluttDato: isoDagerSiden(8),
      tags: ["ikke-fatt-jobben"],
      arbeidsgiver: "Arbeidsgiver",
    },
    {
      id: "f2-s4",
      kolonne: "fullfort",
      type: "Stilling",
      title: "Butikksjef",
      startDato: isoDagerSiden(20),
      sluttDato: isoDagerSiden(15),
      tags: ["ikke-fatt-jobben"],
      arbeidsgiver: "Arbeidsgiver",
    },
  ];

  return [...grunn, ...soknader];
}
