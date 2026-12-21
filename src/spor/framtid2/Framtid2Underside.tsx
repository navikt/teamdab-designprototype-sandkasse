"use client";

import { ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeftIcon } from "@navikt/aksel-icons";
import { Button, Heading } from "@navikt/ds-react";
import { DekoratorHeader } from "@/components/dekorator-lookalike/DekoratorHeader";
import { SomVeilederBanner } from "@/components/SomVeilederBanner";
import { brukerSideHref, trygtRetur } from "@/demo/retur";
import { useDemoRouter } from "@/demo/useOppsett";

// Veileder i profilen: har retur-sti, men er ikke i «Se som bruker».
export function useErVeileder() {
  const sp = useSearchParams();
  return trygtRetur(sp.get("retur")) !== null && sp.get("somVeileder") !== "1";
}

export function Framtid2Underside({ tittel, children }: { tittel: string; children: ReactNode }) {
  const router = useDemoRouter();
  const searchParams = useSearchParams();
  const erVeileder = useErVeileder();
  return (
    <div className="flex flex-col min-h-screen">
      <DekoratorHeader />
      {searchParams.get("somVeileder") === "1" && <SomVeilederBanner />}
      <main className="flex-1 w-full bg-[var(--ax-bg-accent-soft)]">
        <div className="max-w-4xl mx-auto px-6 py-6 flex flex-col gap-4">
          <Button
            variant="tertiary"
            size="small"
            icon={<ArrowLeftIcon aria-hidden />}
            onClick={() => router.push(erVeileder ? trygtRetur(searchParams.get("retur"))! : brukerSideHref(searchParams))}
            className="self-start"
          >
            {erVeileder ? "Tilbake til personprofil" : "Tilbake til aktivitetsplan"}
          </Button>
          <Heading size="large" level="1">{tittel}</Heading>
          {children}
        </div>
      </main>
    </div>
  );
}
