import { useEffect } from "react";
import { Ergebnis } from "./ansichten/Ergebnis.tsx";
import { Fragen } from "./ansichten/Fragen.tsx";
import { Profil } from "./ansichten/Profil.tsx";
import { Report } from "./ansichten/Report.tsx";
import { Start } from "./ansichten/Start.tsx";
import { bewerte } from "./engine/bewerten.ts";
import { dateiname, herunterladen } from "./zustand/datei.ts";
import { modulVon, useStore, type Ansicht } from "./zustand/store.ts";

const SCHRITTE: [Ansicht, string][] = [
  ["profil", "Profil"],
  ["fragen", "Fragen"],
  ["ergebnis", "Ergebnis"],
  ["report", "Report"],
];

/** Heutiges Datum in der Zeitzone des Geräts. */
const heuteLokal = () => {
  const d = new Date();
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map((n) => String(n).padStart(2, "0"))
    .join("-");
};

export function App() {
  const {
    ansicht,
    liste,
    aktivId,
    meldung,
    speicherfehler,
    lade,
    zeige,
    melde,
  } = useStore();
  useEffect(() => {
    void lade();
  }, [lade]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [ansicht]);

  const a = liste.find((x) => x.id === aktivId);
  const heute = heuteLokal();
  const e = a && bewerte(modulVon(a), a, heute);

  return (
    <>
      <header className="kopf">
        <button
          className="marke"
          aria-label="Readiness-Check, zur Startseite"
          onClick={() => {
            zeige("start");
          }}
        >
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <rect width="40" height="40" rx="13" />
            <path d="M11 13l2 2 4-4M11 26l2 2 4-4M21 14h8M21 27h8" />
          </svg>
          Readiness-Check
        </button>
        {a && ansicht !== "start" && (
          <div className="kopf__rechts">
            <nav className="schritte" aria-label="Schritte">
              {SCHRITTE.map(([k, name]) => (
                <button
                  key={k}
                  aria-current={ansicht === k ? "step" : undefined}
                  onClick={() => {
                    zeige(k);
                  }}
                >
                  {name}
                </button>
              ))}
            </nav>
            <button
              className="knopf"
              onClick={() => {
                herunterladen(
                  dateiname(a, ".readiness.json"),
                  JSON.stringify(a, null, 2),
                  "application/json",
                );
              }}
            >
              Datei speichern
            </button>
          </div>
        )}
      </header>
      <main>
        {speicherfehler && (
          <p className="hinweis flaeche--rot" role="alert">
            Der Browser kann nicht speichern. Sichere den Stand mit „Datei
            speichern“.
          </p>
        )}
        {meldung && (
          <p className="hinweis flaeche--gelb" role="alert">
            {meldung}{" "}
            <button
              className="textknopf"
              onClick={() => {
                melde(null);
              }}
            >
              Schließen
            </button>
          </p>
        )}
        {a && e && ansicht !== "start" ? (
          <>
            {ansicht === "profil" && <Profil a={a} />}
            {ansicht === "fragen" && <Fragen a={a} e={e} />}
            {ansicht === "ergebnis" && <Ergebnis a={a} e={e} heute={heute} />}
            {ansicht === "report" && <Report a={a} e={e} heute={heute} />}
          </>
        ) : (
          <Start />
        )}
      </main>
    </>
  );
}
