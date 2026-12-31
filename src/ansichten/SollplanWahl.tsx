import { dateiname, herunterladen } from "../zustand/datei.ts";
import { MAX_NETZPLAN } from "../zustand/netzplan.ts";
import { sollplan } from "../zustand/sollplan.ts";
import { useStore } from "../zustand/store.ts";
import type { Assessment } from "../engine/assessment.ts";

export function SollplanWahl({ a }: { a: Assessment }) {
  const melde = useStore((s) => s.melde);
  const erzeuge = async (datei: File) => {
    if (datei.size > MAX_NETZPLAN) {
      melde("Die Datei ist zu groß für einen Netzplan.");
      return;
    }
    const soll = sollplan(await datei.text());
    if (!soll.ok) {
      melde(soll.grund);
      return;
    }
    herunterladen(
      dateiname(a, "-soll.tiv.json"),
      soll.text,
      "application/json",
    );
    melde(
      `Soll-Plan „${soll.name}“ gespeichert. Bitte prüfe ihn im TI Visualizer.`,
    );
  };
  return (
    <section className="karte netzplan" aria-labelledby="sollplan">
      <div>
        <h2 id="sollplan">Soll-Plan für den TI Visualizer</h2>
        <p className="leise">
          Wähle den heutigen Netzplan. Der Konnektor wird durch ein TI-Gateway
          ersetzt und der neue Plan gespeichert.
        </p>
      </div>
      <label className="knopf dateiwahl">
        Ist-Plan wählen
        <input
          type="file"
          accept=".json,application/json"
          onChange={(ev) => {
            const datei = ev.target.files?.[0];
            ev.target.value = "";
            if (datei) void erzeuge(datei);
          }}
        />
      </label>
    </section>
  );
}
