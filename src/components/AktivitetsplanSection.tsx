import { Heading, Link, Select } from "@navikt/ds-react";
import { MittMal } from "@/spor/naavaerende/MittMal";
import { LeggTilAktivitetMeny } from "./aktivitetsplan/mote/LeggTilAktivitetMeny";
import type { Perspektiv } from "./aktivitetsplan/types";

interface Props {
  perspektiv: Perspektiv;
  onOpprettMote: () => void;
  onOpprettIjobb: () => void;
}

export function AktivitetsplanSection({ perspektiv, onOpprettMote, onOpprettIjobb }: Props) {
  return (
    <div className="flex flex-col gap-4 w-full">
      {/* Top links row */}
      <div className="flex items-center gap-8">
        <Link href="#">Hva er aktivitetsplanen?</Link>
        <Link href="#">Skriv ut</Link>
      </div>

      <Heading size="large" level="1">Aktivitetsplan</Heading>

      <MittMal perspektiv={perspektiv} />

      {/* Actions row */}
      <div className="flex items-center gap-4 w-full">
        <LeggTilAktivitetMeny onVelgMote={onOpprettMote} onVelgIjobb={onOpprettIjobb} />
        <div className="flex justify-end">
          <Select label="" hideLabel className="w-64">
            <option value="navarende">Nåværende periode</option>
          </Select>
        </div>
      </div>
    </div>
  );
}
