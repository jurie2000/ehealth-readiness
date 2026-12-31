import type { Assessment } from "../engine/assessment.ts";
import type { Aufgabe, Ergebnis as Bewertung } from "../engine/bewerten.ts";
import { deutsch, tageZwischen } from "../engine/datum.ts";
import { befund, fazit, ROLLE } from "../texte.ts";
import { modulVon, useStore } from "../zustand/store.ts";
import { SollplanWahl } from "./SollplanWahl.tsx";
import { StatusZeichen, Tore } from "./teile.tsx";

function Balken({ x, a, heute }: { x: Aufgabe; a: Assessment; heute: string }) {
  const spanne = tageZwischen(heute, a.termine.go_live);
  const ende = a.termine[x.tor];
  if (!x.spaetesterBeginn || !ende || spanne <= 0) return null;
  const anteil = (d: string) =>
    Math.min(100, Math.max(0, (tageZwischen(heute, d) / spanne) * 100));
  const links = Math.min(98, anteil(x.spaetesterBeginn));
  return (
    <div className="balken" aria-hidden="true">
      <div
        className={`zeichen--${x.status}`}
        style={{
          left: `${links}%`,
          width: `${Math.max(2, anteil(ende) - links)}%`,
        }}
      />
    </div>
  );
}

export function Ergebnis({
  a,
  e,
  heute,
}: {
  a: Assessment;
  e: Bewertung;
  heute: string;
}) {
  const zeige = useStore((s) => s.zeige);
  const mitAchse = a.termine.go_live > heute;
  return (
    <>
      <h1 className="fazit">{fazit(e)}</h1>
      <p className="leise einleitung">
        {a.kunde || "Ohne Kundenname"}, {modulVon(a).titel}. {e.beantwortet} von{" "}
        {e.gesamt} Fragen beantwortet.
      </p>
      <Tore a={a} e={e} />
      <div className="uebersicht">
        {e.bereiche.map((b) => (
          <button
            key={b.id}
            onClick={() => {
              zeige(
                "fragen",
                e.fragen.find((f) => f.frage.bereich === b.id)?.frage.id,
              );
            }}
          >
            <StatusZeichen status={b.status} />
            <span>
              <strong>{b.kurz}</strong>
              <span className="leise">{befund(b.zahlen)}</span>
            </span>
          </button>
        ))}
      </div>
      <section className="karte">
        <h2>Was bis wann beginnen muss</h2>
        {e.aufgaben.length === 0 ? (
          <p>Es ist nichts offen.</p>
        ) : (
          <>
            <p className="leise">
              {mitAchse
                ? "Der Balken beginnt am spätesten Starttag und endet am Projektstart oder Go-Live. Vorläufe sind Schätzwerte."
                : "Trage im Profil einen künftigen Go-Live ein, um den Zeitplan zu sehen. Vorläufe sind Schätzwerte."}
            </p>
            <ol className="aufgaben">
              {e.aufgaben.map((x) => (
                <li key={x.frage.id}>
                  <button
                    className="aufgabe"
                    onClick={() => {
                      zeige("fragen", x.frage.id);
                    }}
                  >
                    <StatusZeichen status={x.status} />
                    <span>
                      <strong>
                        {x.status === "ungeklaert" && "Klären: "}
                        {x.frage.massnahme.text}
                      </strong>
                      <span className="leise">
                        {ROLLE[x.frage.massnahme.verantwortlich]},{" "}
                        {x.frage.massnahme.vorlauf_tage} Tage Vorlauf
                      </span>
                    </span>
                  </button>
                  <div className="aufgabe__zeit">
                    <strong>
                      {x.spaetesterBeginn
                        ? `Spätestens ${deutsch(x.spaetesterBeginn)}`
                        : "Termin offen"}
                      {x.gefaehrdet && ", Termin gefährdet"}
                    </strong>
                    <Balken x={x} a={a} heute={heute} />
                  </div>
                </li>
              ))}
            </ol>
            {mitAchse && (
              <div className="achse">
                <span>Heute, {deutsch(heute)}</span>
                <span>Go-Live, {deutsch(a.termine.go_live)}</span>
              </div>
            )}
          </>
        )}
      </section>
      {a.modul === "ti-gateway" && <SollplanWahl a={a} />}
      <div className="knoepfe">
        <button
          className="knopf knopf--haupt"
          onClick={() => {
            zeige("report");
          }}
        >
          Report ansehen
        </button>
        <button
          className="knopf"
          onClick={() => {
            zeige("fragen");
          }}
        >
          Antworten ändern
        </button>
      </div>
    </>
  );
}
