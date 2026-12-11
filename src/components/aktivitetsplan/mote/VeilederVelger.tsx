"use client";

import { XMarkIcon } from "@navikt/aksel-icons";
import { BodyShort, Button, Detail, UNSAFE_Combobox as Combobox } from "@navikt/ds-react";
import { useRef, useState } from "react";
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
  const [sok, setSok] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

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
    <div>
      <div
        className="flex items-start gap-1"
        onKeyDown={(e) => {
          // Aksel hindrer ikke innsending med Enter når søkefeltet er tomt.
          if (e.key === "Enter" && e.target === inputRef.current) e.preventDefault();
        }}
      >
        <Combobox
          id={id}
          ref={inputRef}
          className="min-w-0 flex-1"
          size="small"
          label={<BodyShort as="span">{label}</BodyShort>}
          placeholder="Søk på navn eller Nav-ident"
          aria-description={`Viser kontorets veiledere. Søk i hele Nav med minst ${MIN_TEGN_FOR_SOK} tegn.`}
          options={alleOptions}
          filteredOptions={options}
          selectedOptions={valgt}
          onChange={setSok}
          onToggleSelected={(ident, erValgt) => {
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
        {valgtNavn && (
          <div className="mt-8 shrink-0">
            <Button
              type="button"
              size="small"
              variant="tertiary"
              data-color="neutral"
              icon={<XMarkIcon aria-hidden />}
              aria-label="Fjern valgt veileder"
              title="Fjern valgt veileder"
              onClick={() => {
                onVelg("");
                inputRef.current?.focus();
              }}
            />
          </div>
        )}
      </div>
      <div aria-live="polite">
        {statusTekst && <Detail className="mt-2">{statusTekst}</Detail>}
      </div>
    </div>
  );
}
