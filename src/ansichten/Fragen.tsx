import { useEffect, useRef } from "react";
import type { Assessment } from "../engine/assessment.ts";
import type { Ergebnis, FrageErgebnis } from "../engine/bewerten.ts";
import { deutsch } from "../engine/datum.ts";
import { antwortText, quelle, ROLLE, TOR } from "../texte.ts";
import { aktuelleFrage, useStore } from "../zustand/store.ts";
import { StatusZeichen, Tore } from "./teile.tsx";

function Folge({ f, e }: { f: FrageErgebnis; e: Ergebnis }) {
  const aufgabe = e.aufgaben.find((x) => x.frage.id === f.frage.id);
  const titel = {
    rot: `Blockiert den ${f.tor ? TOR[f.tor] : ""}`,
    ungeklaert: "Wird zur Klärungsaufgabe",
    gelb: "Risiko",
    gruen: "Erfüllt",
  }[f.status];
  return (
    <div className={`folge flaeche--${f.status}`}>
      <StatusZeichen status={f.status} />
      <div>
        <strong>{titel}</strong>
        {aufgabe ? (
          <>
            <div>{f.frage.massnahme.text}.</div>
            <div className="leise">
              {ROLLE[f.frage.massnahme.verantwortlich]}
              {aufgabe.spaetesterBeginn &&
                `, spätester Beginn: ${deutsch(aufgabe.spaetesterBeginn)}`}
              {aufgabe.gefaehrdet && ". Der Termin ist gefährdet."}
            </div>
          </>
        ) : (
          <div>Hier ist nichts zu tun.</div>
        )}
      </div>
    </div>
  );
}

export function Fragen({ a, e }: { a: Assessment; e: Ergebnis }) {
  const { antworte, zeige, aendere, frageId } = useStore();
  const ueberschrift = useRef<HTMLHeadingElement>(null);
  const i = aktuelleFrage(a, frageId);
  const f = e.fragen[i];
  const id = f?.frage.id;
  const vorher = useRef(id);
  useEffect(() => {
    // Nach dem Blättern beginnt das Vorlesen bei der neuen Frage
    if (vorher.current !== id) ueberschrift.current?.focus();
    vorher.current = id;
  }, [id]);
  if (!f) return null;
  const { frage } = f;
  // Ohne festgehaltene ID spränge die Ansicht nach dem Antworten zur nächsten offenen Frage
  const waehle = (j: number) => {
    zeige("fragen", e.fragen[j]?.frage.id);
  };
  const bereich = e.bereiche.find((b) => b.id === frage.bereich);

  return (
    <div className="fragen">
      <nav className="karte bereiche" aria-label="Bereiche">
        {e.bereiche.map((b) => (
          <button
            key={b.id}
            aria-current={b.id === frage.bereich ? "true" : undefined}
            onClick={() => {
              waehle(e.fragen.findIndex((x) => x.frage.bereich === b.id));
            }}
          >
            <StatusZeichen status={b.status} />
            <span>
              <strong>{b.kurz}</strong>
              <span className="leise">
                {b.beantwortet} von {b.gesamt} beantwortet
              </span>
            </span>
          </button>
        ))}
      </nav>
      <section className="karte frage" aria-labelledby="frage">
        <div className="frage__kopf leise">
          <span>{bereich?.titel}</span>
          <span>
            Frage {i + 1} von {e.gesamt}
          </span>
        </div>
        <progress value={i + 1} max={e.gesamt} aria-label="Fortschritt" />
        <h1 id="frage" ref={ueberschrift} tabIndex={-1}>
          {frage.frage}
        </h1>
        <p className="leise">{frage.hilfe}</p>
        <div className="antworten" role="group" aria-labelledby="frage">
          {frage.antworten.map((x) => (
            <button
              key={x}
              aria-pressed={f.antwort === x}
              onClick={() => {
                waehle(i);
                antworte(frage.id, x);
              }}
            >
              {antwortText(frage, x)}
            </button>
          ))}
        </div>
        <div aria-live="polite">{f.antwort && <Folge f={f} e={e} />}</div>
        <div className="feld">
          <label htmlFor="notiz">Notiz für den Report</label>
          <textarea
            id="notiz"
            rows={2}
            maxLength={2000}
            value={a.notizen[frage.id] ?? ""}
            aria-describedby="notiz-hinweis"
            onChange={(ev) => {
              waehle(i);
              aendere({
                notizen: { ...a.notizen, [frage.id]: ev.target.value },
              });
            }}
          />
          <span id="notiz-hinweis" className="leise klein">
            Bitte keine Patientendaten, Passwörter oder PINs eintragen.
          </span>
        </div>
        <div className="blaettern">
          <button
            className="knopf"
            onClick={() => {
              if (i) waehle(i - 1);
              else zeige("profil");
            }}
          >
            Zurück
          </button>
          <button
            className="knopf knopf--haupt"
            onClick={() => {
              if (i + 1 < e.gesamt) waehle(i + 1);
              else zeige("ergebnis");
            }}
          >
            {i + 1 < e.gesamt ? "Nächste Frage" : "Ergebnis ansehen"}
          </button>
        </div>
        <div className="quellen leise klein">
          Quelle:{" "}
          {frage.quellen.map((q, n) => {
            const { text, url } = quelle(q);
            return (
              <span key={text}>
                {n > 0 && ", "}
                {url ? (
                  <a href={url} target="_blank" rel="noreferrer">
                    {text}
                  </a>
                ) : (
                  text
                )}
              </span>
            );
          })}
          . Geprüft am {deutsch(frage.geprueft_am)}.
        </div>
      </section>
      <aside aria-label="Zwischenstand">
        <Tore a={a} e={e} />
        <p className="leise klein">
          Der Zwischenstand ändert sich mit jeder Antwort. Alles bleibt in
          diesem Browser.
        </p>
      </aside>
    </div>
  );
}
