"use client";

import type { JSX } from "react";
import { useCopy } from "../copy";

export function FeedFooter(): JSX.Element {
  const { t } = useCopy();
  return (
    <footer className="flex flex-col gap-2 text-footnote text-content-tertiary">
      <p>
        {t.footer.sources}{" "}
        <a
          className="text-content-secondary underline underline-offset-2 hover:text-content"
          href="http://www.koeri.boun.edu.tr/scripts/lst0.asp"
          rel="noreferrer"
          target="_blank"
        >
          {t.footer.kandilli}
        </a>{" "}
        {t.footer.and}{" "}
        <a
          className="text-content-secondary underline underline-offset-2 hover:text-content"
          href="https://deprem.afad.gov.tr/last-earthquakes"
          rel="noreferrer"
          target="_blank"
        >
          AFAD
        </a>
        ,{" "}
        <a
          className="text-content-secondary underline underline-offset-2 hover:text-content"
          href="https://www.emsc-csem.org/"
          rel="noreferrer"
          target="_blank"
        >
          {t.footer.emsc}
        </a>
        . {t.footer.rights}
      </p>
    </footer>
  );
}
