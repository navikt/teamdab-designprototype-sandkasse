"use client";

import { useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { ChevronDownIcon, ChevronUpIcon, CompassIcon, PencilIcon } from "@navikt/aksel-icons";
import { Button, Detail, ExpansionCard, Heading, Modal, ReadMore, Textarea } from "@navikt/ds-react";
import classNames from "classnames";
import type { Perspektiv } from "@/components/aktivitetsplan/types";
import { lagringsNokkel } from "@/demo/oppsett";
import { useLagretTilstand } from "@/demo/useLagretTilstand";
import { useOppsett } from "@/demo/useOppsett";

interface MalVersjon {
  id: string;
  tekst: string;
  dato: string;
  skrevetAv: Perspektiv;
}

export function MittMal({ perspektiv }: { perspektiv: Perspektiv }) {
  const nokkel = lagringsNokkel(useOppsett(), "mal");
  return <MittMalKort key={nokkel} nokkel={nokkel} perspektiv={perspektiv} />;
}

function MittMalKort({ nokkel, perspektiv }: { nokkel: string; perspektiv: Perspektiv }) {
  const [historikk, setHistorikk] = useLagretTilstand<MalVersjon[]>(nokkel, () => []);
  const [redigerer, setRedigerer] = useState(false);
  const [erUtvidet, setErUtvidet] = useState(false);
  const [kanUtvides, setKanUtvides] = useState(false);
  const tekstId = useId();
  const tekstRef = useRef<HTMLDivElement>(null);
  const mal = historikk[0]?.tekst ?? "";
  const sistEndret = historikk[0]?.dato;

  useLayoutEffect(() => {
    const element = tekstRef.current;
    if (!element || erUtvidet) return;

    const malAvkorting = () => setKanUtvides(element.scrollHeight > element.clientHeight + 1);
    malAvkorting();
    const observer = new ResizeObserver(malAvkorting);
    observer.observe(element);
    return () => observer.disconnect();
  }, [mal, erUtvidet]);

  function lagre(tekst: string) {
    if (tekst !== mal) {
      const versjon = { id: crypto.randomUUID(), tekst, dato: new Date().toISOString(), skrevetAv: perspektiv };
      setHistorikk((tidligere) => [versjon, ...tidligere]);
      setErUtvidet(false);
    }
  }

  function veksleUtvidelse() {
    setErUtvidet((utvidet) => !utvidet);
  }

  return (
    <div className={classNames(
      "flex w-full items-start gap-2 rounded-lg border-2 border-ax-border-neutral-subtle bg-ax-bg-default px-4 py-3",
      { "border-dashed": !mal },
    )}>
      <CompassIcon aria-hidden className="mt-1.5 size-5 shrink-0" />
      <div className="min-w-0 flex-1">
        <div
          className={classNames("-mx-1 -mb-1 rounded-sm px-1 py-1", {
            "cursor-pointer hover:bg-ax-bg-neutral-soft": kanUtvides,
          })}
          onClick={kanUtvides ? veksleUtvidelse : undefined}
        >
          <div id={tekstId} ref={tekstRef} className={classNames("wrap-anywhere", { "line-clamp-3": !erUtvidet })}>
            <Heading level="2" size="small" className="inline">Mitt mål:</Heading>{" "}
            <span className="whitespace-pre-wrap">
              {mal || "Du har ikke skrevet hva målet ditt er. Beskriv målet ditt, gjerne både kortsiktige og langsiktige mål og hva slags arbeidsoppgaver du ønsker deg."}
            </span>
          </div>
        </div>
        {mal && sistEndret && (
          <div className="mt-3">
            <Detail className="text-ax-text-neutral-subtle">
              Sist endret:{" "}
              <time dateTime={sistEndret}>{new Date(sistEndret).toLocaleDateString("nb-NO", { dateStyle: "long" })}</time>
            </Detail>
          </div>
        )}
      </div>
      <div className="flex shrink-0">
        <Button type="button" variant="tertiary" size="small" icon={<PencilIcon aria-hidden />} onClick={() => setRedigerer(true)}>
          <span className="sr-only sm:not-sr-only">{mal ? "Rediger" : "Sett et mål"}</span>
        </Button>
        {kanUtvides && (
          <Button
            type="button"
            variant="tertiary"
            data-color="neutral"
            size="small"
            aria-expanded={erUtvidet}
            aria-controls={tekstId}
            aria-label={erUtvidet ? "Skjul hele målet" : "Vis hele målet"}
            icon={erUtvidet ? <ChevronUpIcon aria-hidden /> : <ChevronDownIcon aria-hidden />}
            onClick={veksleUtvidelse}
          />
        )}
      </div>
      {redigerer && (
        <RedigerMal mal={mal} historikk={historikk} perspektiv={perspektiv} onLagre={lagre} onClose={() => setRedigerer(false)} />
      )}
    </div>
  );
}

function RedigerMal({ mal, historikk, perspektiv, onLagre, onClose }: {
  mal: string;
  historikk: MalVersjon[];
  perspektiv: Perspektiv;
  onLagre: (tekst: string) => void;
  onClose: () => void;
}) {
  const [tekst, setTekst] = useState(mal);
  const [visFeil, setVisFeil] = useState(false);
  const historikkId = useId();
  const feltRef = useRef<HTMLTextAreaElement>(null);
  const modalRef = useRef<HTMLDialogElement>(null);
  const maksLengde = 500;
  const feil = !tekst.trim() ? "Du må fylle ut Mitt mål" : tekst.length > maksLengde ? "Du må korte ned teksten til 500 tegn" : undefined;

  function lagre(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (feil) {
      setVisFeil(true);
      feltRef.current?.focus();
      return;
    }
    onLagre(tekst.trim());
    modalRef.current?.close();
  }

  return (
    <Modal
      ref={modalRef}
      open
      portal
      width="medium"
      closeOnBackdropClick
      header={{ heading: "Rediger mitt mål" }}
      onClose={onClose}
      onToggle={(event) => {
        const felt = feltRef.current;
        if (event.currentTarget.open && felt) {
          felt.focus();
          felt.setSelectionRange(felt.value.length, felt.value.length);
        }
      }}
      onBeforeClose={() => tekst === mal || window.confirm("Vil du lukke uten å lagre endringene?")}
    >
      <Modal.Body>
        <ReadMore header="Tips til mål" defaultOpen={historikk.length === 0}>
          Skriv noen ord om hva som er målet ditt, slik at vi kan hjelpe deg bedre.
          <ul className="mt-4 list-disc pl-8">
            <li>Hva er målet på kort og på lang sikt?</li>
            <li>Hva slags jobb ønsker du deg?</li>
          </ul>
        </ReadMore>
        <form className="my-8 space-y-8" onSubmit={lagre}>
          <Textarea
            ref={feltRef}
            label="Mitt mål (obligatorisk)"
            maxLength={maksLengde}
            value={tekst}
            onChange={(event) => setTekst(event.target.value)}
            error={visFeil ? feil : undefined}
          />
          <Button type="submit">Lagre</Button>
        </form>
        {historikk.length > 0 && (
          <ExpansionCard size="small" aria-labelledby={historikkId}>
            <ExpansionCard.Header>
              <ExpansionCard.Title as="h2" size="small" id={historikkId}>Tidligere lagrede mål</ExpansionCard.Title>
            </ExpansionCard.Header>
            <ExpansionCard.Content>
              <ul className="space-y-4">
                {historikk.map(({ id, tekst, dato, skrevetAv }) => (
                  <li key={id}>
                    <strong>Skrevet av {skrevetAv === "veileder" ? "Nav" : perspektiv === "bruker" ? "deg" : "bruker"}</strong>{" "}
                    <time dateTime={dato}>{new Date(dato).toLocaleDateString("nb-NO")}</time>
                    <p className="whitespace-pre-wrap wrap-anywhere">{tekst}</p>
                  </li>
                ))}
              </ul>
            </ExpansionCard.Content>
          </ExpansionCard>
        )}
      </Modal.Body>
    </Modal>
  );
}
