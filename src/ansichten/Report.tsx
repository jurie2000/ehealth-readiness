import { useState } from "react";
import type { Assessment } from "../engine/assessment.ts";
import type { Ergebnis } from "../engine/bewerten.ts";
import { deutsch } from "../engine/datum.ts";
import { alsMarkdown } from "../report/markdown.ts";
import { befund, fazit, ROLLE, STATUS, TOR } from "../texte.ts";
import { dateiname, herunterladen } from "../zustand/datei.ts";
import { modulVon } from "../zustand/store.ts";
import { StatusZeichen, Tore } from "./teile.tsx";

export function Report({
  a,
  e,
  heute,
}: {
  a: Assessment;
  e: Ergebnis;
  heute: string;
}) {
  const modul = modulVon(a);
  const [hinweis, setHinweis] = useState("");
  const markdown = () => alsMarkdown(modul, a, e, heute);
  const kopiere = async () => {
    try {
      await navigator.clipboard.writeText(markdown());
      setHinweis("Markdown ist kopiert.");
    } catch {
      setHinweis("Kopieren ist nicht erlaubt. Nutze „Markdown speichern“.");
    }
  };
  return (
    <>
      <div className="knoepfe werkzeuge">
        <button
          className="knopf knopf--haupt"
          onClick={() => {
            window.print();
          }}
        >
          Als PDF drucken
        </button>
        <button className="knopf" onClick={() => void kopiere()}>
          Markdown kopieren
        </button>
        <button
          className="knopf"
          onClick={() => {
            herunterladen(dateiname(a, ".md"), markdown(), "text/markdown");
          }}
        >
          Markdown speichern
        </button>
        <span className="leise" role="status">
          {hinweis}
        </span>
      </div>
      <article className="blatt">
        <div className="frage__kopf leise klein">
          <span>Readiness-Report</span>
          <span>
            Prüfdatum {deutsch(heute)}, Katalog {modul.version}
          </span>
        </div>
        <h1>
          {a.kunde || "Ohne Kundenname"}: {modul.titel}
        </h1>
        <p className="blatt__fazit">{fazit(e)}</p>
        <Tore a={a} e={e} />
        <p className="leise">
          {e.beantwortet} von {e.gesamt} Fragen beantwortet.
        </p>
        <h2>Bewertung je Bereich</h2>
        <ul className="blatt__bereiche">
          {e.bereiche.map((b) => (
            <li key={b.id}>
              <StatusZeichen status={b.status} />
              <strong>{b.titel}</strong>
              <span>{befund(b.zahlen)}</span>
            </li>
          ))}
        </ul>
        <h2>Maßnahmenplan</h2>
        {e.aufgaben.length === 0 ? (
          <p>Keine Maßnahmen nötig.</p>
        ) : (
          // Auf schmalen Bildschirmen seitlich scrollbar, auch per Tastatur
          <div
            className="tabelle"
            role="region"
            aria-label="Maßnahmenplan"
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
            tabIndex={0}
          >
            <table>
              <thead>
                <tr>
                  <th>Status</th>
                  <th>Maßnahme</th>
                  <th>Verantwortlich</th>
                  <th>Vor</th>
                  <th>Beginn bis</th>
                </tr>
              </thead>
              <tbody>
                {e.aufgaben.map((x) => (
                  <tr key={x.frage.id}>
                    <td className={`schrift--${x.status}`}>
                      {STATUS[x.status]}
                    </td>
                    <td>
                      {x.status === "ungeklaert" && "Klären: "}
                      {x.frage.massnahme.text}
                      {a.notizen[x.frage.id] && (
                        <div className="leise notiz">
                          {a.notizen[x.frage.id]}
                        </div>
                      )}
                    </td>
                    <td>{ROLLE[x.frage.massnahme.verantwortlich]}</td>
                    <td className="ohne-umbruch">{TOR[x.tor]}</td>
                    <td>
                      {x.spaetesterBeginn
                        ? deutsch(x.spaetesterBeginn)
                        : "offen"}
                      {x.gefaehrdet && <div>Termin gefährdet</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="leise klein">
          Vorläufe sind Schätzwerte. Der Report ersetzt keine Rechtsberatung und
          keine Prüfung durch den Anbieter.
        </p>
        <div className="bestaetigung">
          <span>Bestätigt durch</span>
          <span>Datum</span>
        </div>
      </article>
    </>
  );
}
