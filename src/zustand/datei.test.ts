import katalog from "virtual:katalog";
import beispiel from "../../beispiele/mvz-blockiert.readiness.json";
import { dateiname, lies } from "./datei.ts";

const mit = (teil: object) =>
  lies(JSON.stringify({ ...beispiel, ...teil }), katalog);

it("liest eine gültige Datei", () => {
  expect(mit({})).toEqual({ ok: true, assessment: beispiel });
});
it.each([
  ["kaputtes JSON", () => lies("{", katalog), /JSON/],
  ["fremdes Format", () => mit({ format: "ti-visualizer" }), /keine Readiness/],
  ["null", () => lies("null", katalog), /keine Readiness/],
  ["neue Version", () => mit({ schemaVersion: 2 }), /anderen Version/],
  [
    "falsche Antwort",
    () => mit({ antworten: { S1: "vielleicht" } }),
    /beschädigt/,
  ],
  [
    "falsches Datum",
    () => mit({ termine: { projektstart: "", go_live: "31.02." } }),
    /beschädigt/,
  ],
  ["fremdes Modul", () => mit({ modul: "fhir" }), /fhir/],
])("lehnt ab: %s", (_, tun, grund) => {
  const r = tun();
  expect(r.ok).toBe(false);
  if (!r.ok) expect(r.grund).toMatch(grund);
});
it("bildet einen sicheren Dateinamen", () => {
  const r = mit({ kunde: "../Praxis Dr. Müller/" });
  if (!r.ok) throw new Error(r.grund);
  expect(dateiname(r.assessment, ".md")).toBe("praxis-dr-müller-2026-12-30.md");
});
