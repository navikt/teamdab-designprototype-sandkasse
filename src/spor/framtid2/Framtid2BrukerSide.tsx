"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { BodyShort, Heading, Link, LinkCard, ToggleGroup } from "@navikt/ds-react";
import { DekoratorHeader } from "@/components/dekorator-lookalike/DekoratorHeader";
import { SomVeilederBanner } from "@/components/SomVeilederBanner";
import { MalLinje } from "@/components/bruker/MalLinje";
import { ForslagSeksjon } from "@/components/bruker/ForslagSeksjon";
import { useMal } from "@/components/bruker/mal/useMal";
import { erSnart } from "@/components/bruker/sortering";
import { LeggTilAktivitetMeny } from "@/components/aktivitetsplan/mote/LeggTilAktivitetMeny";
import { MoteModaler, MoteModalState } from "@/components/aktivitetsplan/mote/MoteModaler";
import { IjobbModaler, IjobbModalState } from "@/components/aktivitetsplan/ijobb/IjobbModaler";
import { SamtalereferatModal } from "@/components/aktivitetsplan/samtalereferat/SamtalereferatModal";
import { AktivitetDetaljerModal } from "@/components/aktivitetsplan/visning/AktivitetDetaljerModal";
import { RedigerAktivitetModal } from "@/components/aktivitetsplan/visning/RedigerAktivitetModal";
import { AktivitetsKortCard } from "@/components/aktivitetsplan/AktivitetsKortCard";
import { useAktivitetsKort } from "@/components/aktivitetsplan/useAktivitetsKort";
import { AktivitetsKort, AktivitetStatus } from "@/components/aktivitetsplan/types";
import { KalenderAktivitet } from "@/components/bruker/testdata-unge/Timeplan";
import { medRetur, trygtRetur } from "@/demo/retur";
import { lagringsNokkel } from "@/demo/oppsett";
import { useLagretTilstand } from "@/demo/useLagretTilstand";
import { useDemoRouter, useOppsett, useScenario } from "@/demo/useOppsett";
import { MineAktiviteterKalender } from "@/components/bruker/MineAktiviteterKalender";
import { AvtaltInfoModal, RefleksjonsRad, Seksjon, SoknadKravKort, TrengerDinVurdering, VeilederHint } from "./Framtid2Deler";
import { inndel, soknaderSisteUke } from "./inndeling";
import { RefleksjonIModal, RefleksjonModal } from "./RefleksjonDeler";
import { lagHint, reflekterbare, skalSpørres, sorterUbesvarte, ubesvarte, useRefleksjoner } from "./refleksjoner";

type Visning = "liste" | "kalender";

function erIsoDato(dato?: string): dato is string {
  return Boolean(dato && /^\d{4}-\d{2}-\d{2}$/.test(dato));
}

function minutterFraKlokkeslett(klokkeslett?: string): number | undefined {
  const treff = klokkeslett?.match(/^(\d{1,2}):(\d{2})$/);
  if (!treff) return undefined;
  const time = Number(treff[1]);
  const minutt = Number(treff[2]);
  return time >= 0 && time <= 23 && minutt >= 0 && minutt <= 59 ? time * 60 + minutt : undefined;
}

export function Framtid2BrukerSide({ somVeileder, embedded = false }: { somVeileder: boolean; embedded?: boolean }) {
  const router = useRouter();
  const demoRouter = useDemoRouter();
  const oppsett = useOppsett();
  const scenario = useScenario();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [kort, setKort] = useAktivitetsKort();
  const [visning, setVisning] = useLagretTilstand<Visning>(
    lagringsNokkel(oppsett, "visning"),
    () => scenario.startVisning,
  );
  const [avtaltInfo, setAvtaltInfo] = useState(false);
  const [refKort, setRefKort] = useState<AktivitetsKort | null>(null);
  const [moteModal, setMoteModal] = useState<MoteModalState>(null);
  const [ijobbModal, setIjobbModal] = useState<IjobbModalState>(null);
  const [egenaktivitetApen, setEgenaktivitetApen] = useState(false);
  const stickyRef = useRef<HTMLDivElement>(null);
  const [stickyHoyde, setStickyHoyde] = useState(0);
  const { refleksjoner, setRefleksjoner } = useRefleksjoner();
  const venter = useMemo(() => sorterUbesvarte(ubesvarte(kort, refleksjoner)), [kort, refleksjoner]);
  const sporsmal = useMemo(() => venter.filter((k) => skalSpørres(k)), [venter]);
  const hint = useMemo(() => lagHint(kort, refleksjoner), [kort, refleksjoner]);
  const mal = useMal(kort);

  const { naa, pagar, kommende } = useMemo(() => inndel(kort), [kort]);
  const kalenderAktiviteter = useMemo<KalenderAktivitet[]>(() => {
    const aktive = [...naa, ...pagar, ...kommende];
    return aktive.flatMap((k) => {
      if (!erIsoDato(k.startDato)) return [];
      const gyldigSluttDato = erIsoDato(k.sluttDato) && k.sluttDato >= k.startDato ? k.sluttDato : undefined;
      const gjentar = Boolean(k.ukedager?.length);
      const datoTil = gyldigSluttDato ?? (gjentar || k.lopende ? undefined : k.startDato);
      const minutterFra = minutterFraKlokkeslett(k.klokkeslett);
      const sluttMinutter = minutterFraKlokkeslett(k.sluttKlokkeslett);
      const minutterTil = minutterFra === undefined
        ? undefined
        : k.type === "Møte med Nav"
          ? minutterFra + (k.varighetMinutter ?? 30)
          : sluttMinutter !== undefined && sluttMinutter > minutterFra
            ? sluttMinutter
            : undefined;
      const tidTekst =
        minutterFra === undefined
          ? undefined
          : k.type === "Møte med Nav"
            ? `Kl. ${k.klokkeslett}${k.varighet ? ` · ${k.varighet}` : k.varighetMinutter ? ` · ${k.varighetMinutter} min` : ""}`
            : sluttMinutter !== undefined && sluttMinutter > minutterFra
              ? `Kl. ${k.klokkeslett}–${k.sluttKlokkeslett}`
              : `Kl. ${k.klokkeslett}`;
      return [{
        id: k.id,
        tittel: k.title,
        sted: k.moteSted ?? k.arbeidssted,
        beskrivelse: k.beskrivelse,
        datoFra: k.startDato,
        datoTil,
        ukedager: k.ukedager,
        minutterFra,
        minutterTil,
        tidTekst,
        farge: k.kolonne === "gjennomforer" ? "success" as const : k.type === "Møte med Nav" ? "warning" as const : "info" as const,
      }];
    });
  }, [naa, pagar, kommende]);
  const forslag = kort.filter((k) => k.kolonne === "forslag");
  const harSoknadskrav = kort.some((k) => k.type === "Jobbsøking" && k.tags.includes("avtalt-med-nav") && k.kolonne !== "fullfort");
  const antallSoknader = soknaderSisteUke(kort).length;
  const erTom = naa.length + pagar.length + kommende.length === 0 && !harSoknadskrav;

  const aktivitetId = searchParams.get("aktivitetId");
  const redigerModus = searchParams.get("rediger") === "1";
  const aktivtKort = kort.find((k) => k.id === aktivitetId) ?? null;

  useEffect(() => {
    const el = stickyRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setStickyHoyde(el.offsetHeight));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const navigerMedParams = (endringer: Record<string, string | null>) => {
    const nye = new URLSearchParams(searchParams.toString());
    for (const [navn, verdi] of Object.entries(endringer)) {
      if (verdi === null) nye.delete(navn);
      else nye.set(navn, verdi);
    }
    const qs = nye.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };
  const lukkAktivitet = () => navigerMedParams({ aktivitetId: null, rediger: null });

  const underside = (href: string) => {
    if (embedded) {
      const r = new URLSearchParams(searchParams.toString());
      r.delete("aktivitetId");
      r.delete("rediger");
      return medRetur(href, `${pathname}?${r.toString()}`);
    }
    const retur = trygtRetur(searchParams.get("retur"));
    return somVeileder && retur ? medRetur(href, retur, true) : href;
  };
  const gaTil = (href: string) => demoRouter.push(underside(href));

  const oppdaterKolonne = (id: string, kolonne: AktivitetsKort["kolonne"]) =>
    setKort((prev) => prev.map((k) => (k.id === id ? { ...k, kolonne } : k)));

  const handleKlikk = (k: AktivitetsKort) => {
    if (k.type === "Møte med Nav") setMoteModal({ type: "detaljer", id: k.id });
    else if (k.type === "Jobb jeg har nå") setIjobbModal({ type: "detaljer", id: k.id });
    else navigerMedParams({ aktivitetId: k.id, rediger: null });
  };

  const status = (k: AktivitetsKort): AktivitetStatus =>
    k.kolonne === "fullfort" ? "fullfort" : k.kolonne === "avbrutt" ? "avbrutt" : "aktiv";

  const endreStatus = (id: string, s: AktivitetStatus) => {
    oppdaterKolonne(id, s === "aktiv" ? "gjennomforer" : s);
    if (s === "avbrutt") mal.fjernDelmalForAktivitet(id);
    lukkAktivitet();
  };

  const liste = (liste: AktivitetsKort[]) => (
    <div className="flex flex-col gap-4">
      {liste.map((k) => (
        <AktivitetsKortCard
          key={k.id}
          kort={k}
          onKlikk={handleKlikk}
          visSnart={erSnart(k)}
          onAvtaltKlikk={() => setAvtaltInfo(true)}
          visning="romslig"
        />
      ))}
    </div>
  );
  const aktivVisning: Visning = visning === "kalender" ? "kalender" : "liste";

  return (
    <div className={`flex flex-col overflow-x-clip ${embedded ? "" : "min-h-screen"}`}>
      {!embedded && <DekoratorHeader />}
      {somVeileder && <SomVeilederBanner />}
      <main className="flex-1 w-full bg-ax-bg-default">
        <div className={`max-w-4xl mx-auto px-6 ${embedded ? "pt-12" : "pt-6"} pb-[25px] flex flex-col gap-4`}>
          <Heading size="large" level="1">Aktivitetsplan</Heading>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-lg">
            <Link href="#" onClick={(e) => { e.preventDefault(); gaTil("/minaktivitetsplan/arkiv"); }}>Arkiv</Link>
            <Link href="#" onClick={(e) => { e.preventDefault(); gaTil("/minaktivitetsplan/arkiv?type=Samtalereferat"); }}>Samtalereferater</Link>
            <Link href="#">Dialog med veileder</Link>
            <Link href="#">Hva er aktivitetsplanen?</Link>
          </div>
          <MalLinje
            hovedmal={mal.hovedmal}
            onSettHovedmal={mal.setHovedmal}
            delmal={mal.delmal}
            aktiviteter={kort}
            erAktivitetDelmal={mal.erAktivitetDelmal}
            onLeggTilDelmalFraAktivitet={mal.leggTilDelmalFraAktivitet}
            onLeggTilFritekstDelmal={mal.leggTilFritekstDelmal}
            onSettFritekstOppnadd={mal.settFritekstOppnadd}
            onFjernDelmal={mal.fjernDelmal}
            onFlyttDelmal={mal.flyttDelmal}
            visIngenDelmalVarsel={false}
            onSkjulIngenDelmalVarsel={() => {}}
          />
        </div>

        <div
          className="w-screen relative left-1/2 -translate-x-1/2 bg-[var(--ax-bg-accent-soft)]"
          style={{ "--kalender-sticky-top": `${stickyHoyde}px` } as React.CSSProperties}
        >
          <div ref={stickyRef} className="sticky top-0 z-40 bg-[var(--ax-bg-accent-soft)]">
            <div className="max-w-4xl mx-auto px-6 pt-6 pb-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <LeggTilAktivitetMeny
                  onVelgMote={() => setMoteModal({ type: "opprett" })}
                  onVelgIjobb={() => setIjobbModal({ type: "opprett" })}
                  onVelgEgenaktivitet={() => setEgenaktivitetApen(true)}
                />
                <ToggleGroup
                  value={aktivVisning}
                  onChange={(v) => {
                    if (v === "liste" || v === "kalender") setVisning(v);
                  }}
                  size="small"
                  data-color="accent"
                  className="!bg-transparent"
                  aria-label="Vis aktiviteter som"
                  aria-controls="framtid2-aktivitetsvisning"
                >
                  <ToggleGroup.Item value="liste" label="Liste" />
                  <ToggleGroup.Item value="kalender" label="Kalender" />
                </ToggleGroup>
              </div>
            </div>
          </div>

          <div className="max-w-4xl mx-auto px-6 pb-10 flex flex-col gap-8">
            {embedded ? (
              <ForslagSeksjon
                forslag={forslag}
                visning="liste"
                onGodta={() => {}}
                onAvsla={() => {}}
                onTrekkTilbake={(id) => setKort((prev) => prev.filter((k) => k.id !== id))}
                onKortKlikk={handleKlikk}
              />
            ) : (
              forslag.length + sporsmal.length > 0 && (
                <TrengerDinVurdering antall={forslag.length + sporsmal.length}>
                  <ForslagSeksjon
                    forslag={forslag}
                    visning="liste"
                    onGodta={(id) => oppdaterKolonne(id, "planlegger")}
                    onAvsla={(id) => oppdaterKolonne(id, "avbrutt")}
                    onKortKlikk={handleKlikk}
                  />
                  {sporsmal.map((k) => (
                    <RefleksjonsRad key={k.id} kort={k} onSvar={() => setRefKort(k)} />
                  ))}
                </TrengerDinVurdering>
              )
            )}

            {erTom && (
              <BodyShort>Du har ingen aktiviteter ennå. Trykk «Legg til aktivitet» for å komme i gang.</BodyShort>
            )}

            <div id="framtid2-aktivitetsvisning" className="flex flex-col gap-8">
              {aktivVisning === "liste" ? (
                <>
                  {naa.length > 0 && (
                    <Seksjon tittel="De nærmeste dagene">
                      {liste(naa)}
                    </Seksjon>
                  )}

                  {(pagar.length > 0 || harSoknadskrav) && (
                    <Seksjon tittel="Aktiviteter over tid">
                      <div className="flex flex-col gap-4">
                        {harSoknadskrav && (
                          <SoknadKravKort
                            kort={kort}
                            onAvtaltKlikk={() => setAvtaltInfo(true)}
                            onApne={() => gaTil("/minaktivitetsplan/soknader")}
                            lenketekst={embedded ? "Se søknader" : undefined}
                          />
                        )}
                        {pagar.length > 0 && liste(pagar)}
                      </div>
                    </Seksjon>
                  )}

                  {kommende.length > 0 && (
                    <Seksjon tittel="Senere">
                      {liste(kommende)}
                    </Seksjon>
                  )}
                </>
              ) : (
                <div className="-mx-6">
                  {kalenderAktiviteter.length === 0 && (
                    <BodyShort className="px-6 pb-3">Du har ingen daterte aktiviteter å vise i kalenderen.</BodyShort>
                  )}
                  <MineAktiviteterKalender
                    timeplan={kalenderAktiviteter}
                    sentrerPaaNaa={false}
                    mobilAgenda
                    onAktivitetKlikk={(id) => {
                      const aktivitet = kort.find((k) => k.id === id);
                      if (aktivitet) handleKlikk(aktivitet);
                    }}
                  />
                </div>
              )}
            </div>

            {embedded && hint.length > 0 && <VeilederHint hint={hint} />}

            <Seksjon tittel="Samlet">
              <div className="grid gap-3 sm:grid-cols-2">
                <LinkCard>
                  <LinkCard.Title as="h3">
                    <LinkCard.Anchor href={demoRouter.href(underside("/minaktivitetsplan/soknader"))}>Jobbsøknader</LinkCard.Anchor>
                  </LinkCard.Title>
                  <LinkCard.Description>
                    {antallSoknader} sendt siste 7 dager. Se alle søknadene dine på ett sted.
                  </LinkCard.Description>
                </LinkCard>
                <LinkCard>
                  <LinkCard.Title as="h3">
                    <LinkCard.Anchor href={demoRouter.href(underside("/minaktivitetsplan/refleksjoner"))}>Refleksjoner</LinkCard.Anchor>
                  </LinkCard.Title>
                  <LinkCard.Description>
                    {embedded
                      ? `${Object.keys(refleksjoner).length} besvart. ${venter.length} venter på bruker.`
                      : venter.length === 0
                        ? "Du har svart på alt. Takk."
                        : `${venter.length} ${venter.length === 1 ? "søknad" : "søknader"} du kan tenke gjennom.`}
                  </LinkCard.Description>
                </LinkCard>
              </div>
            </Seksjon>
          </div>
        </div>
      </main>

      {aktivtKort?.samtalereferatData && (
        <SamtalereferatModal kort={aktivtKort} perspektiv="bruker" onClose={lukkAktivitet} />
      )}
      {aktivtKort &&
        !aktivtKort.samtalereferatData &&
        aktivtKort.type !== "Møte med Nav" &&
        aktivtKort.type !== "Jobb jeg har nå" && (
          <AktivitetDetaljerModal
            kort={aktivtKort}
            onClose={lukkAktivitet}
            erDelmal={mal.erAktivitetDelmal(aktivtKort.id)}
            onEndreDelmal={(e) => (e ? mal.leggTilDelmalFraAktivitet(aktivtKort.id) : mal.fjernDelmalForAktivitet(aktivtKort.id))}
            status={aktivtKort.kolonne === "forslag" ? undefined : status(aktivtKort)}
            onEndreStatus={aktivtKort.kolonne === "forslag" ? undefined : (s) => endreStatus(aktivtKort.id, s)}
            onOppdater={(ny) => setKort((prev) => prev.map((k) => (k.id === ny.id ? ny : k)))}
            redigerModus={redigerModus}
            onEndreRedigerModus={(v) => navigerMedParams({ rediger: v ? "1" : null })}
            visTidsplan={aktivtKort.type !== "Stilling" && aktivtKort.type !== "Stilling fra Nav"}
            ekstra={
              !embedded && reflekterbare([aktivtKort]).length > 0 ? (
                <RefleksjonIModal
                  r={refleksjoner[aktivtKort.id]}
                  onSvar={() => { setRefKort(aktivtKort); lukkAktivitet(); }}
                  onSeAlle={() => gaTil("/minaktivitetsplan/refleksjoner")}
                />
              ) : undefined
            }
          />
        )}
      {refKort && (
        <RefleksjonModal
          kort={refKort}
          startVerdi={refleksjoner[refKort.id]}
          onLagre={(r) => {
            setRefleksjoner((prev) => ({ ...prev, [refKort.id]: r }));
            setRefKort(null);
          }}
          onClose={() => setRefKort(null)}
        />
      )}
      <AvtaltInfoModal open={avtaltInfo} onClose={() => setAvtaltInfo(false)} />
      <MoteModaler state={moteModal} setState={setMoteModal} kort={kort} setKort={setKort} perspektiv="bruker" brukerNavn="Bruker" />
      <IjobbModaler state={ijobbModal} setState={setIjobbModal} kort={kort} setKort={setKort} perspektiv="bruker" visTidsplan />
      {egenaktivitetApen && (
        <RedigerAktivitetModal
          kort={{
            id: "egenaktivitet-utkast",
            kolonne: "planlegger",
            type: "Jobbrettet egenaktivitet",
            title: "",
            tags: [],
          }}
          opprett
          erVeileder={embedded}
          visTidsplan
          onLagre={(ny) => {
            setKort((prev) => [...prev, { ...ny, id: crypto.randomUUID() }]);
            setEgenaktivitetApen(false);
          }}
          onClose={() => setEgenaktivitetApen(false)}
        />
      )}
    </div>
  );
}
