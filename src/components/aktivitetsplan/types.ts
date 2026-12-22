export type Perspektiv = "veileder" | "bruker";

// «Vis som»-valg i personprofilen. «ny» er den nye aktivitetsplanen (liste/kalender, mål, forslag);
// «gammel-*» er den gamle kanban-tavlen sett fra veileder- eller bruker-perspektiv.
export type Visning = "gammel-veileder" | "gammel-bruker" | "ny";

export type KolonneId =
  | "forslag"
  | "planlegger"
  | "gjennomforer"
  | "fullfort"
  | "avbrutt";

export const KOLONNE_LABELS: Record<KolonneId, string> = {
  forslag: "Forslag",
  planlegger: "Planlegger",
  gjennomforer: "Gjennomfører",
  fullfort: "Fullført",
  avbrutt: "Avbrutt",
};

export const KOLONNE_HELP: Record<KolonneId, string> = {
  forslag: "Aktiviteter som er foreslått, men ikke tatt stilling til ennå.",
  planlegger: "Aktiviteter du planlegger å gjennomføre.",
  gjennomforer: "Aktiviteter du holder på med nå.",
  fullfort: "Aktiviteter som er fullført.",
  avbrutt: "Aktiviteter som er avbrutt.",
};

// Tags som samsvarer med etikett-verdier i prod (aktivitetsplan-repoet):
// stillingsEtikettMapper, stillingFraNavSoknadsstatusMapper, tiltakEtikettMapper
export type TagVariant =
  // Meta
  | "ulest"
  | "avtalt-med-nav"
  // Stilling / Stilling fra Nav
  | "sendt-soknad"           // SOKNAD_SENDT → 'Søknaden er sendt'
  | "skal-pa-intervju"       // INNKALT_TIL_INTERVJU / SKAL_PAA_INTERVJU → 'Skal på intervju'
  | "fatt-jobbtilbud"        // JOBBTILBUD → 'Fått jobbtilbud'
  | "ikke-fatt-jobben"       // AVSLAG / IKKE_FATT_JOBBEN → 'Ikke fått jobben'
  | "fatt-jobben"            // FATT_JOBBEN → 'Fått jobben'
  | "venter-pa-kontakt"      // VENTER → 'Venter på å bli kontaktet'
  | "cv-er-delt"             // CV_DELT → 'CV er delt med arbeidsgiver'
  // Arena-tiltak / ekstern aktivitet
  | "sokt-inn"               // AKTUELL / SOKT_INN → 'Søkt inn på tiltaket'
  | "fatt-plass"             // TILBUD / FATT_PLASS → 'Fått plass på tiltaket'
  | "pa-venteliste"          // VENTELISTE → 'På venteliste'
  | "takket-ja"              // JATAKK / TAKKET_JA → 'Takket ja til tilbud'
  | "takket-nei"             // NEITAKK / TAKKET_NEI → 'Takket nei til tilbud'
  | "infomote"               // INFOMOETE → 'Infomøte før tiltaket'
  | "ikke-mott"              // IKKEM / IKKE_MOETT → 'Ikke møtt på tiltaket'
  | "ikke-aktuell"           // IKKAKTUELL / IKKE_AKTUELL → 'Ikke aktuell for tiltaket'
  | "fatt-avslag";           // AVSLAG (tiltak) → 'Fått avslag'

export type MoteForm = "Oppmøte" | "Videomøte" | "Telefonmøte";

export interface SamtalereferatData {
  dato: string;
  moteform: MoteForm;
  referatTekst: string;
  erReferatPublisert: boolean;
}

// Kolonner en aktivitet må være i for å kunne gjøres til et delmål (aktiv eller gjennomført).
export const DELMAL_KOLONNER: KolonneId[] = ["planlegger", "gjennomforer", "fullfort"];

// Forenklet status vist i AktivitetDetaljerModal. "aktiv" dekker både planlegger og gjennomfører.
export type AktivitetStatus = "aktiv" | "fullfort" | "avbrutt";

export interface Delmal {
  id: string;
  // "aktivitet": tittel/status følger den koblede aktiviteten. "fritekst": frittstående delmål brukeren har skrevet inn selv.
  kilde: "aktivitet" | "fritekst";
  aktivitetId?: string;
  // Kun brukt for kilde "fritekst" (tittel/status for "aktivitet" hentes fra selve aktiviteten).
  tekst?: string;
  oppnadd?: boolean;
}

export type ForhaandsorienteringType = "SEND_STANDARD" | "SEND_PARAGRAF_11_9" | "IKKE_SEND";

export interface Forhaandsorientering {
  type: ForhaandsorienteringType;
  tekst: string;
}

// Innslag i "Historikk"-seksjonen. Aktør ("Veileder"/"Nav") avgjøres ved visning ut fra perspektiv.
export interface HistorikkInnslag {
  tidspunkt: string; // ISO-tidspunkt
  beskrivelse: string; // f.eks. «opprettet aktivitet»
}

export type DeltakerRolle = "Veileder" | "Arbeidsgiver" | "Fadder/Mentor" | "Medisinsk behandler" | "Tiltaksarrangør" | "Tolk" | "Annet";

// Ekstra deltakere utover bruker og veileder, som alltid er med.
export interface Deltaker {
  navn: string;
  roller: DeltakerRolle[];
}

export interface AktivitetsKort {
  id: string;
  kolonne: KolonneId;
  type: string;
  title: string;
  dateRange?: string;
  extraLine?: string;
  tags: TagVariant[];
  hasBlueDot?: boolean;
  samtalereferatData?: SamtalereferatData;
  // Strukturerte datoer (ISO, YYYY-MM-DD) brukt av bruker-flatens sortering/kalendervisning.
  startDato?: string;
  sluttDato?: string;
  // Ukedager for gjentakende aktivitet (ISO: mandag=1 til søndag=7).
  ukedager?: number[];
  // Uten fast dato/klokkeslett, f.eks. løpende jobbsøking. Regnes som løpende også når startDato mangler.
  lopende?: boolean;

  // Mock-detaljer vist i AktivitetDetaljerModal, felter varierer etter type (se prod-repoets aktivitetsdetaljer).
  beskrivelse?: string;
  lenke?: string;
  arbeidsgiver?: string;
  arbeidssted?: string;
  kontaktperson?: string;
  frist?: string;
  stillingsandel?: string;
  ansettelsesforhold?: string;
  mal?: string;
  huskeliste?: string;
  soknadsstatus?: TagVariant;
  moteform?: MoteForm;
  // Klokkeslett (HH:MM), brukt for "Møte med Nav" som har én dato + ett tidspunkt i stedet for Fra/Til.
  klokkeslett?: string;
  sluttKlokkeslett?: string;
  varighet?: string;
  // Kilden til `varighet` for "Møte med Nav" (varighet vises formatert, f.eks. «1 time, 30 minutter»).
  varighetMinutter?: number;
  // «Møtested eller annen praktisk informasjon» for "Møte med Nav".
  moteSted?: string;
  deltakere?: Deltaker[];
  avtalt?: boolean;
  forhaandsorientering?: Forhaandsorientering;
  // Begrunnelse oppgitt ved avbrudd/fullføring, vist i detaljvisningen.
  avsluttetKommentar?: string;
  historikk?: HistorikkInnslag[];
  // Referat for "Møte med Nav" (egen datamodell fra `samtalereferatData`, som brukes av Samtalereferat-kort).
  referat?: string;
  erReferatPublisert?: boolean;
  hensikt?: string;
  forberedelser?: string;
  arrangor?: string;
  deltakelseProsent?: string;
  dagerPerUke?: string;
  behandlingstype?: string;
  behandlingssted?: string;
  oppfolgingFraNav?: string;
  // Generiske rader, brukt av leseorienterte typer som Arbeidstrening.
  detaljRader?: { label: string; verdi: string }[];
}
