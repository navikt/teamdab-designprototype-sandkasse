"use client";

import { Checkbox, CheckboxGroup, TextField } from "@navikt/ds-react";

export interface TidsplanVerdier {
  ukedager: number[];
  klokkeslett: string;
  sluttKlokkeslett: string;
}

export interface TidsplanFeil {
  klokkeslett?: string;
  sluttKlokkeslett?: string;
}

interface Props {
  verdi: TidsplanVerdier;
  onChange: (v: TidsplanVerdier) => void;
  visFeil: boolean;
  disabled?: boolean;
}

const UKEDAGER = [
  { verdi: 1, tekst: "Mandag" },
  { verdi: 2, tekst: "Tirsdag" },
  { verdi: 3, tekst: "Onsdag" },
  { verdi: 4, tekst: "Torsdag" },
  { verdi: 5, tekst: "Fredag" },
  { verdi: 6, tekst: "Lørdag" },
  { verdi: 7, tekst: "Søndag" },
];

export function validerTidsplan(verdi: TidsplanVerdier): TidsplanFeil {
  const feil: TidsplanFeil = {};
  const tilMinutter = (tid: string) => {
    const treff = /^(?:[01]\d|2[0-3]):[0-5]\d$/.exec(tid);
    if (!treff) return undefined;
    const [timer, minutter] = tid.split(":").map(Number);
    return timer * 60 + minutter;
  };
  const start = verdi.klokkeslett ? tilMinutter(verdi.klokkeslett) : undefined;
  const slutt = verdi.sluttKlokkeslett ? tilMinutter(verdi.sluttKlokkeslett) : undefined;
  if (verdi.klokkeslett && start === undefined) {
    feil.klokkeslett = "Skriv inn fra klokkeslett som tt:mm, for eksempel 08:30";
  } else if (verdi.sluttKlokkeslett && !verdi.klokkeslett) {
    feil.klokkeslett = "Fyll ut fra klokkeslett når du har fylt ut til klokkeslett";
  }
  if (verdi.sluttKlokkeslett && verdi.klokkeslett) {
    if (start !== undefined && (slutt === undefined || slutt <= start)) {
      feil.sluttKlokkeslett = "Til klokkeslett må være etter fra klokkeslett";
    }
  }

  return feil;
}

export function TidsplanFelter({ verdi, onChange, visFeil, disabled = false }: Props) {
  const feil = visFeil ? validerTidsplan(verdi) : {};

  return (
    <div className="flex flex-col gap-6">
      <CheckboxGroup
        legend="Velg hvilke ukedager du gjør aktiviteten"
        description="Hvis du ikke velger noen ukedager, vises aktiviteten i hele perioden."
        value={verdi.ukedager.map(String)}
        disabled={disabled}
        onChange={(valgte: string[]) =>
          onChange({ ...verdi, ukedager: valgte.map(Number).sort((a, b) => a - b) })
        }
      >
        <div className="flex flex-wrap gap-x-4">
          {UKEDAGER.map((dag) => (
            <Checkbox key={dag.verdi} value={String(dag.verdi)}>
              {dag.tekst}
            </Checkbox>
          ))}
        </div>
      </CheckboxGroup>
      <div className="grid grid-cols-2 gap-4">
        <TextField
          id="tidsplan-start"
          type="time"
          label="Fra klokkeslett (valgfritt)"
          value={verdi.klokkeslett}
          disabled={disabled}
          error={feil.klokkeslett}
          onChange={(e) => onChange({ ...verdi, klokkeslett: e.target.value })}
        />
        <TextField
          id="tidsplan-slutt"
          type="time"
          label="Til klokkeslett (valgfritt)"
          value={verdi.sluttKlokkeslett}
          disabled={disabled}
          error={feil.sluttKlokkeslett}
          onChange={(e) => onChange({ ...verdi, sluttKlokkeslett: e.target.value })}
        />
      </div>
    </div>
  );
}
