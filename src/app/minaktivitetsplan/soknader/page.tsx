"use client";

import { Suspense, useState } from "react";
import { Alert, BodyShort, Button, Heading, Modal, TextField } from "@navikt/ds-react";
import { PlusIcon } from "@navikt/aksel-icons";
import { AktivitetsKortCard } from "@/components/aktivitetsplan/AktivitetsKortCard";
import { AktivitetDetaljerModal } from "@/components/aktivitetsplan/visning/AktivitetDetaljerModal";
import { useAktivitetsKort } from "@/components/aktivitetsplan/useAktivitetsKort";
import { AktivitetsKort } from "@/components/aktivitetsplan/types";
import { AvtaltInfoModal, SoknadKravKort } from "@/spor/framtid2/Framtid2Deler";
import { RefleksjonIModal, RefleksjonModal } from "@/spor/framtid2/RefleksjonDeler";
import { reflekterbare, useRefleksjoner } from "@/spor/framtid2/refleksjoner";
import { useDemoRouter } from "@/demo/useOppsett";
import { Framtid2Underside, useErVeileder } from "@/spor/framtid2/Framtid2Underside";
import { erSoknadsrelatert, kravStatus } from "@/spor/framtid2/inndeling";

const UNDER_ARBEID = ["sendt-soknad", "venter-pa-kontakt", "cv-er-delt", "skal-pa-intervju", "fatt-jobbtilbud"];

function dato(): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString().slice(0, 10);
}

function Innhold() {
  const [kort, setKort] = useAktivitetsKort();
  const [aktivt, setAktivt] = useState<AktivitetsKort | null>(null);
  const [avtaltInfo, setAvtaltInfo] = useState(false);
  const [registrerApen, setRegistrerApen] = useState(false);
  const erVeileder = useErVeileder();
  const { refleksjoner, setRefleksjoner } = useRefleksjoner();
  const router = useDemoRouter();
  const [refKort, setRefKort] = useState<AktivitetsKort | null>(null);
  const [tittel, setTittel] = useState("");
  const [feil, setFeil] = useState<string>();
  const [nettopp, setNettopp] = useState(false);

  const soknader = kort.filter((k) => k.type !== "Jobbsøking" && erSoknadsrelatert(k) && k.kolonne !== "forslag" && k.kolonne !== "avbrutt");
  const sorter = (a: AktivitetsKort, b: AktivitetsKort) => (b.startDato ?? "").localeCompare(a.startDato ?? "");
  const underArbeid = soknader.filter((k) => k.kolonne !== "fullfort" && !k.tags.includes("ikke-fatt-jobben")).sort(sorter);
  const ferdige = soknader.filter((k) => k.kolonne === "fullfort" || k.tags.includes("ikke-fatt-jobben")).sort(sorter);
  const forslag = kort.filter((k) => k.type === "Stilling" && k.kolonne === "forslag");
  const harKrav = kort.some((k) => k.type === "Jobbsøking" && k.tags.includes("avtalt-med-nav") && k.kolonne !== "fullfort");
  const { antall, krav, oppfylt } = kravStatus(kort);

  const registrer = () => {
    if (!tittel.trim()) {
      setFeil("Skriv hvilken stilling du har søkt på.");
      return;
    }
    setKort((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        kolonne: "gjennomforer",
        type: "Stilling",
        title: tittel.trim(),
        startDato: dato(),
        tags: [UNDER_ARBEID[0]] as AktivitetsKort["tags"],
        arbeidsgiver: "Arbeidsgiver",
      },
    ]);
    setTittel("");
    setFeil(undefined);
    setRegistrerApen(false);
    setNettopp(true);
  };

  const liste = (k: AktivitetsKort[]) => (
    <div className="flex flex-col gap-4">
      {k.map((x) => <AktivitetsKortCard key={x.id} kort={x} onKlikk={setAktivt} visning="romslig" />)}
    </div>
  );

  return (
    <Framtid2Underside tittel="Jobbsøknader">
      {harKrav && <SoknadKravKort kort={kort} onAvtaltKlikk={() => setAvtaltInfo(true)} />}
      {nettopp && (
        <Alert variant="success" size="small" closeButton onClose={() => setNettopp(false)}>
          Søknaden er lagt til. {oppfylt ? `Du har nådd ${krav} søknader denne uken.` : `Du har ${antall} av ${krav} siste 7 dager.`}
        </Alert>
      )}
      {!erVeileder && <Button variant="primary" icon={<PlusIcon aria-hidden />} onClick={() => setRegistrerApen(true)} className="self-start">
        Registrer en søknad
      </Button>}

      <section className="flex flex-col gap-3" aria-label="Søknader under arbeid">
        <Heading level="2" size="medium">Under arbeid</Heading>
        {underArbeid.length === 0 ? <BodyShort>Ingen søknader under arbeid.</BodyShort> : liste(underArbeid)}
      </section>

      {forslag.length > 0 && (
        <section className="flex flex-col gap-3" aria-label="Foreslåtte jobber">
          <Heading level="2" size="medium">Jobber du kan søke på</Heading>
          {liste(forslag)}
        </section>
      )}

      {ferdige.length > 0 && (
        <section className="flex flex-col gap-3" aria-label="Avsluttede søknader">
          <Heading level="2" size="medium">Avsluttet</Heading>
          {liste(ferdige)}
        </section>
      )}

      {aktivt && (
        <AktivitetDetaljerModal
          kort={aktivt}
          onClose={() => setAktivt(null)}
          onOppdater={(ny) => { setKort((prev) => prev.map((k) => (k.id === ny.id ? ny : k))); setAktivt(ny); }}
          ekstra={
            !erVeileder && reflekterbare([aktivt]).length > 0 ? (
              <RefleksjonIModal
                r={refleksjoner[aktivt.id]}
                onSvar={() => { setRefKort(aktivt); setAktivt(null); }}
                onSeAlle={() => router.push("/minaktivitetsplan/refleksjoner")}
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
      <Modal open={registrerApen} onClose={() => setRegistrerApen(false)} header={{ heading: "Registrer en søknad" }} width="small">
        <Modal.Body>
          <TextField label="Hvilken stilling har du søkt på?" value={tittel} onChange={(e) => setTittel(e.target.value)} error={feil} />
        </Modal.Body>
        <Modal.Footer>
          <Button onClick={registrer}>Registrer</Button>
          <Button variant="tertiary" onClick={() => setRegistrerApen(false)}>Avbryt</Button>
        </Modal.Footer>
      </Modal>
    </Framtid2Underside>
  );
}

export default function SoknaderPage() {
  return (
    <Suspense>
      <Innhold />
    </Suspense>
  );
}
