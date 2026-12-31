import type { ReactNode } from "react";
import type { Assessment } from "../engine/assessment.ts";
import type { Profilfeld } from "../katalog/schema.ts";
import { TOR } from "../texte.ts";
import { belegeVor, liesNetzplan, MAX_NETZPLAN } from "../zustand/netzplan.ts";
import { modulVon, useStore } from "../zustand/store.ts";

const Feld = ({
  id,
  name,
  children,
}: {
  id: string;
  name: string;
  children: ReactNode;
}) => (
  <div className="feld">
    <label htmlFor={id}>{name}</label>
    {children}
  </div>
);

function Eingabe({ feld, a }: { feld: Profilfeld; a: Assessment }) {
  const aendere = useStore((s) => s.aendere);
  const id = `profil-${feld.id}`;
  const wert = a.profil[feld.id] ?? "";
  const setze = (w: string | string[]) => {
    aendere({ profil: { ...a.profil, [feld.id]: w } });
  };

  if (feld.typ === "mehrfach") {
    const gewaehlt = [wert].flat();
    return (
      <fieldset className="feld feld--breit">
        <legend>{feld.frage}</legend>
        <div className="haken">
          {feld.optionen.map((o) => (
            <label key={o.wert}>
              <input
                type="checkbox"
                checked={gewaehlt.includes(o.wert)}
                onChange={(ev) => {
                  setze(
                    feld.optionen
                      .map((x) => x.wert)
                      .filter((x) =>
                        x === o.wert ? ev.target.checked : gewaehlt.includes(x),
                      ),
                  );
                }}
              />
              {o.text}
            </label>
          ))}
        </div>
      </fieldset>
    );
  }
  if (feld.typ === "auswahl")
    return (
      <Feld id={id} name={feld.frage}>
        <select
          id={id}
          value={wert}
          onChange={(ev) => {
            setze(ev.target.value);
          }}
        >
          <option value="">Bitte wählen</option>
          {feld.optionen.map((o) => (
            <option key={o.wert} value={o.wert}>
              {o.text}
            </option>
          ))}
        </select>
      </Feld>
    );
  return (
    <Feld id={id} name={feld.frage}>
      <input
        id={id}
        type={feld.typ === "zahl" ? "number" : "text"}
        min={0}
        maxLength={200}
        value={wert}
        onChange={(ev) => {
          setze(ev.target.value);
        }}
      />
    </Feld>
  );
}

function NetzplanWahl({ a }: { a: Assessment }) {
  const { aendere, melde } = useStore();
  const lies = async (datei: File) => {
    if (datei.size > MAX_NETZPLAN) {
      melde("Die Datei ist zu groß für einen Netzplan.");
      return;
    }
    const plan = liesNetzplan(await datei.text());
    if (!plan.ok) {
      melde(plan.grund);
      return;
    }
    const { profil, uebernommen, behalten } = belegeVor(
      modulVon(a).profil,
      a.profil,
      plan.werte,
    );
    aendere({ profil });
    melde(
      [
        uebernommen.length
          ? `Aus dem Netzplan „${plan.name}“ übernommen: ${uebernommen.join(", ")}. Bitte prüfe die Angaben.`
          : `Aus dem Netzplan „${plan.name}“ gab es nichts zu übernehmen.`,
        ...(behalten.length
          ? [
              `Der Plan weicht hier ab, deine Angabe bleibt: ${behalten.join(", ")}.`,
            ]
          : []),
      ].join(" "),
    );
  };
  return (
    <section className="karte netzplan" aria-labelledby="netzplan">
      <div>
        <h2 id="netzplan">Netzplan aus dem TI Visualizer</h2>
        <p className="leise">
          Füllt leere Felder im Profil aus. Der Plan bleibt auf diesem Gerät und
          wird nicht gespeichert.
        </p>
      </div>
      <label className="knopf dateiwahl">
        Netzplan einlesen
        <input
          type="file"
          accept=".json,application/json"
          onChange={(ev) => {
            const datei = ev.target.files?.[0];
            ev.target.value = "";
            if (datei) void lies(datei);
          }}
        />
      </label>
    </section>
  );
}

export function Profil({ a }: { a: Assessment }) {
  const { aendere, zeige } = useStore();
  const { projektstart, go_live } = a.termine;
  return (
    <>
      <h1>Wer wird geprüft?</h1>
      <p className="leise einleitung">
        Das Profil wird nicht bewertet. Es bestimmt, welche Fragen erscheinen.
      </p>
      <NetzplanWahl a={a} />
      <form
        className="karte formular"
        onSubmit={(ev) => {
          ev.preventDefault();
          zeige("fragen");
        }}
      >
        <Feld id="kunde" name="Kunde">
          <input
            id="kunde"
            autoComplete="off"
            maxLength={200}
            value={a.kunde}
            onChange={(ev) => {
              aendere({ kunde: ev.target.value });
            }}
          />
        </Feld>
        {modulVon(a).profil.map((f) => (
          <Eingabe key={f.id} feld={f} a={a} />
        ))}
        {(["projektstart", "go_live"] as const).map((t) => (
          <Feld key={t} id={t} name={TOR[t]}>
            <input
              id={t}
              type="date"
              min="2020-01-01"
              max="2099-12-31"
              value={a.termine[t]}
              onChange={(ev) => {
                aendere({ termine: { ...a.termine, [t]: ev.target.value } });
              }}
            />
          </Feld>
        ))}
        {projektstart && go_live && go_live < projektstart && (
          <p className="hinweis flaeche--gelb" role="alert">
            Der Go-Live liegt vor dem Projektstart.
          </p>
        )}
        <div className="feld--breit">
          <button className="knopf knopf--haupt">Weiter zu den Fragen</button>
        </div>
      </form>
    </>
  );
}
