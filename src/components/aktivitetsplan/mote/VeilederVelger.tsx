"use client";

import { ChevronDownIcon, ChevronUpIcon } from "@navikt/aksel-icons";
import { BodyShort, Button, Detail, ErrorMessage, Radio, RadioGroup, TextField } from "@navikt/ds-react";
import { KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { EGEN_ENHET, MAKS_TREFF, MIN_TEGN_FOR_SOK, VEILEDERE_PA_ENHET, VeilederValg, finnVeileder, finnVeilederPaIdent, sokVeiledere } from "./veiledere";
import { visningsNavn } from "./moteUtils";

interface Props {
  id: string;
  label?: string;
  // Identer som allerede er valgt på andre veilederrader, og som ikke skal kunne velges igjen.
  utelukk?: string[];
  // Valgt veileders navn i visningsformat («Fornavn Etternavn»).
  valgtNavn: string;
  onVelg: (navn: string) => void;
  feil?: string;
}

// Samme mønster som Dropdown i veilarbportefoljeflatefs: knapp med aria-expanded og et panel som legger seg over innholdet.
export function VeilederVelger({ id, label = "Veileder", utelukk = [], valgtNavn, onVelg, feil }: Props) {
  const labelId = useId();
  const panelId = useId();
  const feilId = useId();
  const [apen, setApen] = useState(false);
  const [sok, setSok] = useState("");
  const [valgtIdent, setValgtIdent] = useState("");
  const rotRef = useRef<HTMLDivElement>(null);
  const sokRef = useRef<HTMLInputElement>(null);

  const gjeldende = finnVeileder(valgtNavn, visningsNavn);

  const apne = () => {
    setSok("");
    setValgtIdent(gjeldende?.ident ?? "");
    setApen(true);
  };
  const lukk = () => {
    setApen(false);
    document.getElementById(id)?.focus();
  };

  useEffect(() => {
    if (apen) sokRef.current?.focus();
  }, [apen]);

  useEffect(() => {
    if (!apen) return;
    const utenfor = (e: MouseEvent) => {
      if (!rotRef.current?.contains(e.target as Node)) setApen(false);
    };
    document.addEventListener("mousedown", utenfor);
    return () => document.removeEventListener("mousedown", utenfor);
  }, [apen]);

  const sokAktivt = sok.trim().length >= MIN_TEGN_FOR_SOK;
  const { treff: alleTreff, flere } = sokAktivt ? sokVeiledere(sok, utelukk) : { treff: VEILEDERE_PA_ENHET, flere: false };
  const treff = alleTreff.filter((v) => !utelukk.includes(v.ident));
  // Nåværende valg vises øverst også når det ligger utenfor kontoret, så det ikke forsvinner fra listen uten søk.
  const liste: VeilederValg[] =
    !sokAktivt && gjeldende && !treff.some((v) => v.ident === gjeldende.ident) ? [gjeldende, ...treff] : treff;

  const statusTekst =
    sok.trim() && !sokAktivt
      ? `Skriv minst ${MIN_TEGN_FOR_SOK} tegn for å søke blant alle veiledere`
      : flere
        ? `Viser de ${MAKS_TREFF} første treffene. Skriv mer for å snevre inn.`
        : "";

  const valgtErSynlig = liste.some((v) => v.ident === valgtIdent);
  const kanVelge = valgtErSynlig && valgtIdent !== gjeldende?.ident;
  const tilSkjermleser = !apen
    ? ""
    : liste.length === 0
      ? "Ingen treff"
      : sokAktivt
        ? `${liste.length} treff${flere ? ", flere finnes" : ""}`
        : "";

  const velg = () => {
    const valgt = finnVeilederPaIdent(valgtIdent);
    if (valgt) onVelg(visningsNavn(valgt.navn));
    lukk();
  };

  const tastIPanel = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!apen) return;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      lukk();
      return;
    }
    // Enter i søkefeltet eller på en radioknapp skal ikke sende inn møteskjemaet.
    const mal = e.target as HTMLElement;
    if (e.key === "Enter" && mal instanceof HTMLInputElement) {
      e.preventDefault();
      if (mal.type === "radio" && kanVelge) velg();
    }
  };

  return (
    <div
      ref={rotRef}
      className="relative"
      onKeyDown={tastIPanel}
      onBlur={(e) => {
        const ny = e.relatedTarget as Node | null;
        if (apen && ny && !e.currentTarget.contains(ny)) setApen(false);
      }}
    >
      <div aria-live="polite" className="sr-only">
        {tilSkjermleser}
      </div>
      <BodyShort as="span" id={labelId} className="block mb-2">
        {label}
      </BodyShort>
      <button
        id={id}
        type="button"
        onClick={() => (apen ? setApen(false) : apne())}
        aria-expanded={apen}
        aria-controls={apen ? panelId : undefined}
        aria-labelledby={`${labelId} ${id}`}
        aria-describedby={feil ? feilId : undefined}
        className="flex w-full items-center justify-between text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ax-border-focus)]"
        style={{
          padding: "var(--ax-space-6) var(--ax-space-12)",
          font: "inherit",
          background: "var(--ax-bg-default)",
          border: `1px solid ${feil ? "var(--ax-border-danger)" : "var(--ax-border-neutral-strong)"}`,
          borderRadius: "var(--ax-radius-8, 8px)",
          color: "var(--ax-text-neutral)",
        }}
      >
        <span>{valgtNavn || "Velg veileder"}</span>
        {apen ? <ChevronUpIcon aria-hidden /> : <ChevronDownIcon aria-hidden />}
      </button>
      <div id={feilId} aria-live="polite">
        {feil && <ErrorMessage showIcon className="mt-2">{feil}</ErrorMessage>}
      </div>

      {apen && (
        <div
          id={panelId}
          tabIndex={-1}
          className="absolute left-0 right-0 z-50 mt-1 shadow-lg outline-none"
          style={{
            background: "var(--ax-bg-default)",
            border: "1px solid var(--ax-border-default)",
            borderRadius: "var(--ax-radius-8, 8px)",
            padding: "var(--ax-space-16)",
          }}
        >
          <TextField
            ref={sokRef}
            label="Søk blant alle veiledere i Nav"
            description="Navn eller Nav-ident"
            size="small"
            value={sok}
            onChange={(e) => setSok(e.target.value)}
            autoComplete="off"
          />
          <div>{statusTekst && <Detail className="mt-2">{statusTekst}</Detail>}</div>

          <div className="mt-3" style={{ border: "1px solid var(--ax-border-neutral-subtle)", borderRadius: "var(--ax-radius-4, 4px)" }}>
            {liste.length === 0 && (
              <div style={{ padding: "var(--ax-space-12) var(--ax-space-16)" }}>
                <BodyShort size="small">Ingen treff</BodyShort>
              </div>
            )}
            <RadioGroup
              legend="Velg veileder"
              hideLegend
              value={valgtIdent}
              onChange={(v: string) => setValgtIdent(v)}
              className={liste.length === 0 ? "hidden" : "max-h-60 overflow-y-auto overscroll-contain"}
              style={{ padding: "var(--ax-space-12) var(--ax-space-16)" }}
            >
              {liste.map((v) => (
                <Radio key={v.ident} value={v.ident} size="small">
                  {visningsNavn(v.navn)}
                  <Detail as="span" className="block">
                    {[v.ident, v.enhet !== EGEN_ENHET ? v.enhet : ""].filter(Boolean).join(" · ")}
                  </Detail>
                </Radio>
              ))}
            </RadioGroup>
          </div>

          <div className="mt-4 flex gap-3">
            <Button type="button" size="small" onClick={velg} disabled={!kanVelge}>
              Velg
            </Button>
            <Button type="button" size="small" variant="secondary" onClick={lukk}>
              Lukk
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
