"use client";

import { ChevronDownIcon, XMarkIcon } from "@navikt/aksel-icons";
import { BodyShort, Button, Detail, UNSAFE_Combobox as Combobox } from "@navikt/ds-react";
import { useEffect, useRef, useState } from "react";
import { EGEN_ENHET, MAKS_TREFF, MIN_TEGN_FOR_SOK, VEILEDERE_PA_ENHET, finnVeileder, finnVeilederPaIdent, sokVeiledere } from "./veiledere";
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

export function VeilederVelger({ id, label = "Veileder", utelukk = [], valgtNavn, onVelg, feil }: Props) {
  const [apen, setApen] = useState(false);
  const [sok, setSok] = useState("");
  const rotRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const velgerRef = useRef(false);

  useEffect(() => {
    if (!apen) return;
    const lukkUtenfor = (e: PointerEvent) => {
      if (e.target instanceof Node && !rotRef.current?.contains(e.target)) {
        setApen(false);
        setSok("");
      }
    };
    document.addEventListener("pointerdown", lukkUtenfor);
    return () => document.removeEventListener("pointerdown", lukkUtenfor);
  }, [apen]);

  const gjeldende = finnVeileder(valgtNavn, visningsNavn);
  const sokAktivt = sok.trim().length >= MIN_TEGN_FOR_SOK;
  const { treff: alleTreff, flere } = sokAktivt ? sokVeiledere(sok, utelukk) : { treff: VEILEDERE_PA_ENHET, flere: false };
  const treff = alleTreff.filter((v) => !utelukk.includes(v.ident));
  const options = treff.map((v) => ({
    value: v.ident,
    label: [visningsNavn(v.navn), v.ident, v.enhet !== EGEN_ENHET ? v.enhet : ""].filter(Boolean).join(" · "),
  }));
  const valgt = valgtNavn ? [{ value: gjeldende?.ident ?? valgtNavn, label: valgtNavn }] : [];
  // Aksel viser valgt rad også utenfor søketreffene. Tastaturvalg krever at raden finnes i options.
  const alleOptions = [...options, ...valgt.filter((v) => !options.some((o) => o.value === v.value))];

  const statusTekst =
    sok.trim() && !sokAktivt
      ? `Skriv minst ${MIN_TEGN_FOR_SOK} tegn for å søke blant alle veiledere`
      : flere
        ? `Viser de ${MAKS_TREFF} første treffene. Skriv mer for å snevre inn.`
        : "";

  return (
    <div
      ref={rotRef}
      className="relative"
      onClick={(e) => {
        if (e.target === inputRef.current && !velgerRef.current) setApen(true);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setApen(false);
          setSok("");
        }
      }}
      onKeyDown={(e) => {
        if (e.target !== inputRef.current) return;
        // Enter i velgeren skal aldri sende inn møteskjemaet.
        if (e.key === "Enter") e.preventDefault();
        if (["ArrowDown", "End", "PageDown"].includes(e.key) ||
          (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey)) {
          setApen(true);
        }
        if (e.key === "Escape" && apen) {
          e.preventDefault();
          e.stopPropagation();
          setApen(false);
          setSok("");
        }
      }}
    >
      <Combobox
        id={id}
        ref={inputRef}
        size="small"
        label={<BodyShort as="span">{label}</BodyShort>}
        aria-description={`Viser kontorets veiledere. Søk i hele Nav med minst ${MIN_TEGN_FOR_SOK} tegn.`}
        options={alleOptions}
        filteredOptions={options}
        selectedOptions={valgt}
        shouldShowSelectedOptions={false}
        toggleListButton={false}
        isListOpen={apen}
        inputClassName="pr-16!"
        value={apen ? sok : valgtNavn}
        onFocus={() => {
          if (velgerRef.current) return;
          setSok("");
          setApen(true);
        }}
        onChange={(verdi) => {
          if (apen) setSok(verdi);
        }}
        onToggleSelected={(ident, erValgt) => {
          // Aksel flytter fokus tilbake etter valg. Det skal ikke åpne listen igjen.
          velgerRef.current = true;
          queueMicrotask(() => { velgerRef.current = false; });
          setApen(false);
          setSok("");
          if (!erValgt) {
            onVelg("");
            return;
          }
          const veileder = finnVeilederPaIdent(ident);
          if (!veileder) throw new Error(`Ukjent veileder: ${ident}`);
          onVelg(visningsNavn(veileder.navn));
        }}
        error={feil}
      />
      {/* Samme midtjusterte søkehint med og uten valgt veileder. */}
      {!sok && (apen || !valgtNavn) && (
        <div aria-hidden className="pointer-events-none absolute top-8 left-3 right-16 h-8 flex items-center text-[var(--ax-text-neutral-subtle)]">
          <BodyShort as="span" size="small" className="truncate">Søk på navn eller Nav-ident</BodyShort>
        </div>
      )}
      <div className="absolute top-8 right-0 h-8 flex items-center">
        {valgtNavn && (
          <Button
            type="button"
            size="xsmall"
            variant="tertiary"
            data-color="neutral"
            icon={<XMarkIcon aria-hidden />}
            aria-label="Fjern valgt veileder"
            title="Fjern valgt veileder"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              onVelg("");
              setSok("");
              inputRef.current?.focus();
            }}
          />
        )}
        <Button
          type="button"
          size="xsmall"
          variant="tertiary"
          data-color="neutral"
          icon={<ChevronDownIcon aria-hidden className={apen ? "rotate-180" : undefined} />}
          aria-label={apen ? "Lukk veilederlisten" : "Åpne veilederlisten"}
          aria-expanded={apen}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            inputRef.current?.focus();
            setSok("");
            setApen(!apen);
          }}
        />
      </div>
      <div aria-live="polite">
        {statusTekst && <Detail className="mt-2">{statusTekst}</Detail>}
      </div>
    </div>
  );
}
