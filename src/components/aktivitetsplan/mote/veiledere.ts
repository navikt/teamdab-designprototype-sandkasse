import { VEILEDER_NAVN } from "./moteUtils";

export interface VeilederValg {
  ident: string;
  // Samme format som VEILEDER_NAVN: «Etternavn, Fornavn».
  navn: string;
  enhet: string;
}

export const EGEN_ENHET = "Enhet Nord";
export const MIN_TEGN_FOR_SOK = 3;
export const MAKS_TREFF = 10;

// Testnavn etter reglene i AGENTS.md: ordkombinasjoner, ingen egennavn, generiske enhetsnavn.
// Prefikset "TEST" gjør at identene aldri kan matche et reelt Nav-ident (én bokstav + seks sifre).
const EGEN_IDENT = "TEST0001";
const KOLLEGAER = [
  "Utsikt, Stille",
  "Balanse, Skarp",
  "Kunnskap, Fattig",
  "Horisont, Rolig",
  "Lykt, Varm",
  "Bro, Sterk",
  "Fjær, Lett",
  "Lås, Tung",
];
const SUBSTANTIV = ["Bølge", "Trapp", "Fyrlykt", "Tåke", "Lanterne", "Nøkkel", "Vindu", "Sluse", "Tønne", "Hengsel", "Port", "Stjerne"];
const ADJEKTIV = ["Glad", "Rask", "Klar", "Mild", "Modig", "Nøktern", "Ivrig", "Stø", "Blid", "Våken", "Tydelig", "Åpen"];
const ANDRE_ENHETER = ["Enhet Sør", "Enhet Øst", "Enhet Vest", "Enhet Midt", "Enhet Kyst", "Enhet Indre"];

const ANDRE: VeilederValg[] = SUBSTANTIV.flatMap((s, i) =>
  ADJEKTIV.map((a, j) => ({
    ident: `TEST${String(100 + i * ADJEKTIV.length + j).padStart(4, "0")}`,
    navn: `${s}, ${a}`,
    enhet: ANDRE_ENHETER[(i + j) % ANDRE_ENHETER.length],
  })),
);

export const EGEN_VEILEDER: VeilederValg = { ident: EGEN_IDENT, navn: VEILEDER_NAVN, enhet: EGEN_ENHET };

// Eget kontor: innlogget veileder først, deretter alfabetisk på etternavn.
export const VEILEDERE_PA_ENHET: VeilederValg[] = [
  EGEN_VEILEDER,
  ...KOLLEGAER.map((navn, i) => ({ ident: `TEST${String(10 + i).padStart(4, "0")}`, navn, enhet: EGEN_ENHET })).sort((a, b) =>
    a.navn.localeCompare(b.navn, "nb"),
  ),
];

const ALLE_VEILEDERE: VeilederValg[] = [...VEILEDERE_PA_ENHET, ...ANDRE];

export const finnVeileder = (visningsnavn: string, visning: (navn: string) => string) =>
  ALLE_VEILEDERE.find((v) => visning(v.navn) === visningsnavn);

export const finnVeilederPaIdent = (ident: string) => ALLE_VEILEDERE.find((v) => v.ident === ident);

const normaliser = (s: string) => s.toLowerCase().replace(/,/g, " ").replace(/\s+/g, " ").trim();

// Søker i navn (begge rekkefølger) og Nav-ident, på tvers av alle enheter.
export function sokVeiledere(sok: string, utelukk: string[] = []): { treff: VeilederValg[]; flere: boolean } {
  const q = normaliser(sok);
  const ord = q.split(" ");
  const alle = ALLE_VEILEDERE.filter((v) => {
    if (utelukk.includes(v.ident)) return false;
    const tekst = normaliser(`${v.navn} ${v.ident}`);
    return ord.every((o) => tekst.includes(o));
  });
  return { treff: alle.slice(0, MAKS_TREFF), flere: alle.length > MAKS_TREFF };
}
