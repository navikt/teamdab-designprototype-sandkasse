"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { TimeplanAktivitet, TimeplanFarge } from "./timeplanTestdata";

const UKEDAGER = ["Mandag", "Tirsdag", "Onsdag", "Torsdag", "Fredag", "Lørdag", "Søndag"];

export type TimeplanVisning = "uke" | "dag";
const FORSTE_TIME = 7;
const SISTE_TIME = 23; // kalenderen slutter ved 23:00
const TIME_HOYDE_REM = 5;
const MIN_KOLONNE_REM = 6.5;
const HEADER_HOYDE_REM = 3.5;

export type KalenderAktivitet = TimeplanAktivitet | (Pick<TimeplanAktivitet, "id" | "tittel" | "sted" | "beskrivelse" | "farge"> & {
  datoFra: string;
  datoTil?: string;
  ukedager?: number[];
  minutterFra?: number;
  minutterTil?: number;
  tidTekst?: string;
});

const FARGE_KLASSER: Record<TimeplanFarge, string> = {
  info: "bg-ax-bg-info-moderate border-ax-border-info-subtle",
  success: "bg-ax-bg-success-moderate border-ax-border-success-subtle",
  warning: "bg-ax-bg-warning-moderate border-ax-border-warning-subtle",
  danger: "bg-ax-bg-danger-moderate border-ax-border-danger-subtle",
  "meta-purple": "bg-ax-bg-meta-purple-moderate border-ax-border-meta-purple-subtle",
  "meta-lime": "bg-ax-bg-meta-lime-moderate border-ax-border-meta-lime-subtle",
  "brand-magenta": "bg-ax-bg-brand-magenta-moderate border-ax-border-brand-magenta-subtle",
};

interface TimeplanProps {
  aktiviteter: KalenderAktivitet[];
  ukeStart: Date;
  visning: TimeplanVisning;
  valgtDag: Date;
  onAktivitetKlikk: (aktivitet: KalenderAktivitet) => void;
  sentrerPaaNaa?: boolean;
  mobilAgenda?: boolean;
}

interface SynligAktivitet {
  aktivitet: KalenderAktivitet;
  fra: number;
  til: number;
  minutterFra?: number;
  minutterTil?: number;
  tidTekst?: string;
  punktTid: boolean;
}

function leggTilDager(dato: Date, dager: number): Date {
  const d = new Date(dato);
  d.setDate(d.getDate() + dager);
  return d;
}

function datoNokkel(dato: Date): string {
  const aar = dato.getFullYear();
  const maaned = String(dato.getMonth() + 1).padStart(2, "0");
  const dag = String(dato.getDate()).padStart(2, "0");
  return `${aar}-${maaned}-${dag}`;
}

function klokkeslett(minutter: number): string {
  return `${String(Math.floor(minutter / 60)).padStart(2, "0")}:${String(minutter % 60).padStart(2, "0")}`;
}

export function Timeplan({ aktiviteter, ukeStart, visning, valgtDag, onAktivitetKlikk, sentrerPaaNaa = true, mobilAgenda = false }: TimeplanProps) {
  const datoer = visning === "uke" ? [0, 1, 2, 3, 4, 5, 6].map((i) => leggTilDager(ukeStart, i)) : [valgtDag];
  const dager = datoer.map((dato) => ({ dato, nokkel: datoNokkel(dato), ukedagIndeks: (dato.getDay() + 6) % 7 }));
  const antallKolonner = dager.length;
  const erDag = visning === "dag";
  const synligeAktiviteter = aktiviteter.flatMap<SynligAktivitet>((aktivitet) => {
    const datert = "datoFra" in aktivitet;
    const minutterFra = datert ? aktivitet.minutterFra : aktivitet.timeFra * 60;
    const minutterTil = datert ? aktivitet.minutterTil : aktivitet.timeTil * 60;
    const tidTekst = datert ? aktivitet.tidTekst : undefined;
    const punktTid = datert && minutterFra !== undefined && minutterTil === undefined;

    if (datert) {
      const omfatterDag = ({ nokkel, ukedagIndeks }: (typeof dager)[number]) =>
        nokkel >= aktivitet.datoFra &&
        (aktivitet.datoTil === undefined || nokkel <= aktivitet.datoTil) &&
        (aktivitet.ukedager === undefined || aktivitet.ukedager.includes(ukedagIndeks + 1));
      const dagIndekser = dager.flatMap((dag, indeks) => omfatterDag(dag) ? [indeks] : []);
      if (dagIndekser.length === 0) return [];
      // A recurring date activity is an occurrence on each selected day, not a
      // multi-day block spanning the gaps between those days.
      if (aktivitet.ukedager !== undefined) {
        return dagIndekser.map((indeks) => ({
          aktivitet, fra: indeks, til: indeks, minutterFra, minutterTil, tidTekst, punktTid,
        }));
      }
      return [{
        aktivitet,
        fra: dagIndekser[0],
        til: dagIndekser[dagIndekser.length - 1],
        minutterFra,
        minutterTil,
        tidTekst,
        punktTid,
      }];
    }

    const dagIndekser = dager.flatMap(({ ukedagIndeks }, indeks) =>
      ukedagIndeks + 1 >= aktivitet.ukedagFra && ukedagIndeks + 1 <= aktivitet.ukedagTil ? [indeks] : [],
    );
    if (dagIndekser.length === 0) return [];
    return [{
      aktivitet,
      fra: dagIndekser[0],
      til: dagIndekser[dagIndekser.length - 1],
      minutterFra,
      minutterTil,
      punktTid: false,
    }];
  });
  const aktiviteterUtenTid = synligeAktiviteter.filter(({ minutterFra }) => minutterFra === undefined);
  const aktiviteterMedTid = synligeAktiviteter.filter(
    (a): a is typeof a & { minutterFra: number } => a.minutterFra !== undefined,
  );
  const forsteKalendertime = Math.min(FORSTE_TIME, ...aktiviteterMedTid.map(({ minutterFra }) => Math.floor(minutterFra / 60)));
  const sisteKalendertime = Math.min(24, Math.max(SISTE_TIME, ...aktiviteterMedTid.map(({ minutterFra, minutterTil }) =>
    Math.ceil((minutterTil ?? minutterFra + 1) / 60),
  )));
  const timer = Array.from({ length: sisteKalendertime - forsteKalendertime }, (_, i) => forsteKalendertime + i);
  const antallRaderUtenTid = aktiviteterUtenTid.length;
  const forsteTidsrad = antallRaderUtenTid + 2;
  const agendaDager = mobilAgenda ? dager.map((dag, indeks) => {
    const forDag = synligeAktiviteter.filter(({ fra, til }) => fra <= indeks && til >= indeks);
    return {
      ...dag,
      utenTid: forDag.filter(({ minutterFra }) => minutterFra === undefined),
      medTid: forDag
        .filter((aktivitet): aktivitet is typeof aktivitet & { minutterFra: number } => aktivitet.minutterFra !== undefined)
        .sort((a, b) => a.minutterFra - b.minutterFra),
    };
  }) : [];
  const [naa, setNaa] = useState<Date | null>(null);
  useEffect(() => {
    setNaa(new Date());
    const id = setInterval(() => setNaa(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  const iDagIndeks = naa ? datoer.findIndex((d) => d.toDateString() === naa.toDateString()) : -1;
  const minutterIDag = naa ? naa.getHours() * 60 + naa.getMinutes() : 0;

  const gridRef = useRef<HTMLDivElement>(null);
  const sondeRef = useRef<HTMLDivElement>(null);
  // Horisontal scroll gjør containeren til scroll-container, og da fungerer ikke position: sticky mot siden.
  // Headerraden flyttes derfor med transform ved sidescroll.
  useEffect(() => {
    const grid = gridRef.current;
    const sonde = sondeRef.current;
    if (!grid || !sonde) return;
    const oppdater = () => {
      const celler = grid.querySelectorAll<HTMLElement>("[data-header-celle]");
      const stickyTop = parseFloat(getComputedStyle(sonde).top) || 0;
      const headerHoyde = celler[0]?.offsetHeight ?? 0;
      const forskyvning = Math.min(
        Math.max(0, stickyTop - grid.getBoundingClientRect().top),
        Math.max(0, grid.offsetHeight - headerHoyde),
      );
      celler.forEach((c) => (c.style.transform = `translateY(${forskyvning}px)`));
    };
    oppdater();
    window.addEventListener("scroll", oppdater, { passive: true });
    window.addEventListener("resize", oppdater);
    const observer = new ResizeObserver(oppdater);
    observer.observe(grid);
    return () => {
      window.removeEventListener("scroll", oppdater);
      window.removeEventListener("resize", oppdater);
      observer.disconnect();
    };
  }, [visning]);

  const naaLinjeRef = useRef<HTMLDivElement>(null);
  const harSentrert = useRef(false);
  const naaLinjeSynlig = iDagIndeks >= 0 && minutterIDag >= forsteKalendertime * 60 && minutterIDag < sisteKalendertime * 60;
  useEffect(() => {
    if (harSentrert.current || !naaLinjeSynlig) return;
    harSentrert.current = true;
    if (!sentrerPaaNaa) return;
    naaLinjeRef.current?.scrollIntoView({ block: "center" });
  }, [naaLinjeSynlig, sentrerPaaNaa]);

  return (
    <>
    {mobilAgenda && (
      <div className="divide-y divide-ax-border-neutral-subtle border-y border-ax-border-neutral-subtle sm:hidden">
        {agendaDager.map(({ dato, nokkel, ukedagIndeks, utenTid, medTid }) => {
          const datoTekst = dato.toLocaleDateString("nb-NO", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
          return (
            <section key={nokkel} aria-labelledby={`agenda-dag-${nokkel}`} className="py-4">
              <h2 id={`agenda-dag-${nokkel}`} className="mb-3 text-base font-semibold text-ax-text-neutral">
                <span>{UKEDAGER[ukedagIndeks]}</span>
                <span className="ml-2 font-normal text-ax-text-subtle">
                  {dato.toLocaleDateString("nb-NO", { day: "numeric", month: "long" })}
                </span>
                <span className="sr-only">, {dato.toLocaleDateString("nb-NO", { year: "numeric" })}</span>
              </h2>
              {utenTid.length > 0 && (
                <div className="mb-4">
                  <h3 className="mb-2 text-sm font-semibold text-ax-text-subtle">Uten klokkeslett</h3>
                  <ul className="space-y-2">
                    {utenTid.map(({ aktivitet }) => (
                      <li key={`${aktivitet.id}-${nokkel}-uten-tid`}>
                        <button
                          type="button"
                          onClick={() => onAktivitetKlikk(aktivitet)}
                          className={`w-full rounded-md border px-3 py-3 text-left font-medium text-ax-text-neutral focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ax-border-accent ${FARGE_KLASSER[aktivitet.farge]}`}
                        >
                          {aktivitet.tittel}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {medTid.length > 0 && (
                <div>
                  <h3 className="mb-2 text-sm font-semibold text-ax-text-subtle">Med klokkeslett</h3>
                  <ol className="space-y-2">
                    {medTid.map(({ aktivitet, minutterFra, minutterTil, tidTekst }) => {
                      const tid = tidTekst ?? (minutterTil === undefined
                        ? klokkeslett(minutterFra)
                        : `${klokkeslett(minutterFra)}–${klokkeslett(minutterTil)}`);
                      return (
                        <li key={`${aktivitet.id}-${nokkel}-${minutterFra}`}>
                          <button
                            type="button"
                            onClick={() => onAktivitetKlikk(aktivitet)}
                            aria-label={`${aktivitet.tittel}, ${tid}`}
                            className={`flex w-full items-start gap-3 rounded-md border px-3 py-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ax-border-accent ${FARGE_KLASSER[aktivitet.farge]}`}
                          >
                            <span className="min-w-12 pt-0.5 text-sm font-semibold tabular-nums text-ax-text-neutral">{tid}</span>
                            <span className="min-w-0 flex-1">
                              <span className="block font-medium text-ax-text-neutral">{aktivitet.tittel}</span>
                              {aktivitet.sted && <span className="mt-1 block text-sm text-ax-text-neutral-subtle">{aktivitet.sted}</span>}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              )}
              {utenTid.length === 0 && medTid.length === 0 && (
                <p className="text-sm text-ax-text-subtle">Ingen aktiviteter</p>
              )}
            </section>
          );
        })}
      </div>
    )}
    <div className={`${mobilAgenda ? "hidden sm:block" : ""} overflow-x-auto border-y border-ax-border-neutral-subtle sm:rounded-md sm:border`}>
      <div
        ref={gridRef}
        className="relative grid"
        style={{
          minWidth: erDag ? undefined : `${2.75 + MIN_KOLONNE_REM * antallKolonner}rem`,
          gridTemplateColumns: `2.75rem repeat(${antallKolonner}, minmax(${erDag ? 0 : MIN_KOLONNE_REM}${erDag ? "" : "rem"}, 1fr))`,
          gridTemplateRows: `${HEADER_HOYDE_REM}rem ${antallRaderUtenTid ? `repeat(${antallRaderUtenTid}, minmax(3.5rem, auto)) ` : ""}repeat(${timer.length}, ${TIME_HOYDE_REM}rem)`,
        }}
      >
        <div data-header-celle className="sticky left-0 z-30 border-b border-r border-ax-border-neutral-subtle bg-ax-bg-neutral-soft" style={{ gridColumn: 1, gridRow: 1 }} />
        {dager.map(({ dato, ukedagIndeks }, i) => (
          <div
            key={dato.toDateString()}
            data-header-celle
            className={`relative z-20 flex flex-col items-center justify-center gap-0.5 border-b border-ax-border-neutral-subtle bg-ax-bg-neutral-soft py-1 ${erDag ? "text-sm sm:text-base" : "text-xs sm:text-sm"} font-semibold text-ax-text-neutral`}
            style={{ gridColumn: i + 2, gridRow: 1 }}
          >
            <span>{UKEDAGER[ukedagIndeks]}</span>
            <span className={`${erDag ? "text-sm" : "text-xs"} font-normal text-ax-text-subtle`}>
              {dato.toLocaleDateString("nb-NO", { day: "2-digit", month: "2-digit" })}
            </span>
          </div>
        ))}

        <div
          ref={sondeRef}
          aria-hidden
          className="pointer-events-none invisible absolute"
          style={{ top: "var(--kalender-header-top, 0px)" }}
        />
        {antallRaderUtenTid > 0 && (
          <div
            className="sticky left-0 z-20 flex items-center justify-center border-r border-ax-border-neutral-subtle bg-ax-bg-neutral-soft px-1 text-center text-[10px] leading-tight text-ax-text-subtle"
            style={{ gridColumn: 1, gridRow: `2 / ${antallRaderUtenTid + 2}` }}
          >
            Uten klokkeslett
          </div>
        )}
        {aktiviteterUtenTid.map(({ aktivitet, fra, til }, indeks) => {
          const rad = indeks + 2;
          return (
            <Fragment key={aktivitet.id}>
              {dager.map((dag, kolonne) => (
                <div
                  key={`${aktivitet.id}-${dag.dato.toDateString()}`}
                  aria-hidden
                  className="border-b border-r border-ax-border-neutral-subtle"
                  style={{ gridColumn: kolonne + 2, gridRow: rad }}
                />
              ))}
              <button
                type="button"
                onClick={() => onAktivitetKlikk(aktivitet)}
                className={`relative z-10 m-1 flex min-h-12 cursor-pointer flex-col justify-center overflow-hidden rounded-md border px-2 py-1 text-left leading-snug transition hover:brightness-95 active:brightness-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ax-border-accent ${FARGE_KLASSER[aktivitet.farge]}`}
                style={{ gridColumn: `${fra + 2} / ${til + 3}`, gridRow: rad }}
              >
                <span className="font-medium text-ax-text-neutral">{aktivitet.tittel}</span>
              </button>
            </Fragment>
          );
        })}
        <div
          className="sticky left-0 z-10 border-r border-ax-border-neutral-subtle bg-ax-bg-default"
          style={{ gridColumn: 1, gridRow: `${forsteTidsrad} / ${timer.length + forsteTidsrad}` }}
        />
        {timer.map((time, i) => (
          <Fragment key={time}>
            <div
              className="sticky left-0 z-20 pr-2 text-right text-xs sm:text-sm text-ax-text-subtle"
              style={{ gridColumn: 1, gridRow: i + forsteTidsrad }}
            >
              <span className={`absolute right-2 ${time === forsteKalendertime ? "top-1" : "top-0 -translate-y-1/2"}`}>{time}:00</span>
            </div>
            {dager.map((dag, j) => (
              <div
                key={`${time}-${dag.dato.toDateString()}`}
                className="border-b border-r border-ax-border-neutral-subtle"
                style={{ gridColumn: j + 2, gridRow: i + forsteTidsrad }}
              />
            ))}
          </Fragment>
        ))}

        {naaLinjeSynlig && (
          <div
            aria-hidden
            className="pointer-events-none relative z-[5]"
            style={{ gridColumn: `2 / ${antallKolonner + 2}`, gridRow: `${forsteTidsrad} / ${timer.length + forsteTidsrad}` }}
          >
            <div ref={naaLinjeRef} className="absolute inset-x-0 h-0.5" style={{ top: `${((minutterIDag - forsteKalendertime * 60) / (timer.length * 60)) * 100}%`, backgroundColor: "var(--ax-bg-danger-strong)" }}>
              <div className="absolute rounded-full" style={{ left: `calc(${(iDagIndeks / antallKolonner) * 100}% - 4px)`, top: -3, width: 8, height: 8, backgroundColor: "var(--ax-bg-danger-strong)" }} />
            </div>
          </div>
        )}

        {aktiviteterMedTid.map(({ aktivitet: a, fra, til, minutterFra, minutterTil, tidTekst, punktTid }) => {
          const synligTil = Math.min(minutterTil ?? minutterFra + 1, sisteKalendertime * 60);
          const forsteTime = Math.floor(minutterFra / 60);
          const sisteTime = Math.ceil(synligTil / 60);
          const tidsradFra = forsteTidsrad + forsteTime - forsteKalendertime;
          const tidsradTil = forsteTidsrad + sisteTime - forsteKalendertime;
          const toppRem = ((minutterFra - forsteTime * 60) / 60) * TIME_HOYDE_REM;
          const hoydeRem = ((synligTil - minutterFra) / 60) * TIME_HOYDE_REM;
          const kortInnslag = hoydeRem < 3;
          return (
            <div
              key={a.id}
              className="relative z-10 min-h-0"
              style={{ gridColumn: `${fra + 2} / ${til + 3}`, gridRow: `${tidsradFra} / ${tidsradTil}` }}
            >
              <button
                type="button"
                onClick={() => onAktivitetKlikk(a)}
                aria-label={tidTekst ? `${a.tittel}, ${tidTekst}` : punktTid ? `${a.tittel}, kl. ${klokkeslett(minutterFra)}` : undefined}
                title={tidTekst ? `${a.tittel} · ${tidTekst}` : punktTid ? `${a.tittel} · kl. ${klokkeslett(minutterFra)}` : undefined}
                className={`absolute left-0.5 right-0.5 z-10 flex cursor-pointer flex-col items-start justify-center gap-0.5 overflow-hidden rounded-md border px-1 py-1 text-left leading-snug transition hover:brightness-95 active:brightness-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ax-border-accent sm:px-2 ${erDag ? "text-sm sm:text-base" : "text-xs sm:text-sm"} ${FARGE_KLASSER[a.farge]}`}
                style={{ top: `${toppRem}rem`, height: `${Math.max(hoydeRem, 1.5)}rem` }}
              >
                <span className={`max-w-full font-medium text-ax-text-neutral ${kortInnslag ? "truncate" : ""}`}>{a.tittel}</span>
                {!kortInnslag && tidTekst && <span className="text-xs leading-snug text-ax-text-neutral-subtle">{tidTekst}</span>}
                {!kortInnslag && a.sted && <span className={`${erDag ? "text-sm" : "text-xs"} leading-snug text-ax-text-neutral-subtle`}>{a.sted}</span>}
              </button>
            </div>
          );
        })}
      </div>
    </div>
    </>
  );
}
