import { useState } from "react";
import beispiel from "../../beispiele/mvz-blockiert.readiness.json";
import { deutsch } from "../engine/datum.ts";
import { lies, MAX_BYTES } from "../zustand/datei.ts";
import { alleModule, modulVon, useStore } from "../zustand/store.ts";

export function Start() {
  const { liste, neu, oeffne, uebernimm, entferne, melde } = useStore();
  const [loeschen, setLoeschen] = useState<string | null>(null);

  const oeffneText = (text: string) => {
    const r = lies(text, alleModule);
    if (r.ok) uebernimm(r.assessment);
    else melde(r.grund);
  };
  const oeffneDatei = async (datei: File) => {
    if (datei.size > MAX_BYTES) {
      melde("Die Datei ist zu groß.");
      return;
    }
    try {
      oeffneText(await datei.text());
    } catch {
      melde("Die Datei lässt sich nicht lesen.");
    }
  };

  return (
    <>
      <h1>Ist der Kunde startklar?</h1>
      <p className="leise einleitung">
        Beantwortet gemeinsam die Fragen. Du siehst sofort, was Projektstart
        oder Go-Live blockiert und wer bis wann handeln muss.
      </p>
      <div className="spalten">
        <section className="karte breit">
          <h2>Neue Prüfung</h2>
          {alleModule.map((m) => (
            <div key={m.id} className="modul">
              <div>
                <strong>{m.titel}</strong>
                <div className="leise">
                  {m.beschreibung} {m.fragen.length} Fragen, Katalog {m.version}
                  .
                </div>
              </div>
              <button
                className="knopf knopf--haupt"
                aria-label={`Prüfung beginnen: ${m.titel}`}
                onClick={() => {
                  neu(m.id);
                }}
              >
                Prüfung beginnen
              </button>
            </div>
          ))}
        </section>
        <section className="karte schmal">
          <h2>Aus Datei</h2>
          <label className="knopf dateiwahl">
            Datei öffnen
            <input
              type="file"
              accept=".json,application/json"
              onChange={(ev) => {
                const datei = ev.target.files?.[0];
                ev.target.value = "";
                if (datei) void oeffneDatei(datei);
              }}
            />
          </label>
          <button
            className="knopf"
            onClick={() => {
              oeffneText(JSON.stringify(beispiel));
            }}
          >
            Beispiel ansehen
          </button>
        </section>
      </div>
      {liste.length > 0 && (
        <section className="karte">
          <h2>In diesem Browser gespeichert</h2>
          <ul className="gespeichert">
            {liste.map((a) => (
              <li key={a.id}>
                <div>
                  <strong>{a.kunde || "Ohne Kundenname"}</strong>
                  <div className="leise">
                    {modulVon(a).titel}, geändert am{" "}
                    {deutsch(a.geaendertAm.slice(0, 10))}
                  </div>
                </div>
                <div className="knoepfe">
                  <button
                    className="knopf"
                    aria-label={`${a.kunde || "Ohne Kundenname"} öffnen`}
                    onClick={() => {
                      oeffne(a.id);
                    }}
                  >
                    Öffnen
                  </button>
                  <button
                    className="knopf"
                    aria-label={`${a.kunde || "Ohne Kundenname"} ${loeschen === a.id ? "endgültig löschen" : "löschen"}`}
                    onBlur={() => {
                      setLoeschen(null);
                    }}
                    onClick={() => {
                      if (loeschen === a.id) entferne(a.id);
                      else setLoeschen(a.id);
                    }}
                  >
                    {loeschen === a.id ? "Endgültig löschen?" : "Löschen"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
