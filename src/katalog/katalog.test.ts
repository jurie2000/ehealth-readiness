import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import katalog from "virtual:katalog";
import { ladeKatalog } from "./laden.ts";

const kopie = () => {
  const ordner = mkdtempSync(join(tmpdir(), "katalog-"));
  cpSync(resolve("katalog"), ordner, { recursive: true });
  return ordner;
};
const ersetze = (datei: string, alt: string, neu: string) => {
  const text = readFileSync(datei, "utf8");
  expect(text).toContain(alt);
  writeFileSync(datei, text.replace(alt, neu));
};

it("liefert die Module mit ihren Fragen", () => {
  expect(katalog.map((m) => [m.id, m.fragen.length])).toEqual([
    ["epa-emp", 22],
    ["fhir-isik", 35],
    ["it-sicherheit", 30],
    ["ki-rag", 28],
    ["pvs-wechsel", 26],
    ["ti-gateway", 34],
    ["ti-popp-vsdm", 30],
  ]);
});

it("nimmt ein neues Modul allein durch einen Ordner auf", () => {
  const ordner = kopie();
  cpSync(join(ordner, "ti-gateway"), join(ordner, "neu"), { recursive: true });
  ersetze(join(ordner, "neu/modul.yaml"), "id: ti-gateway", "id: neu");
  expect(ladeKatalog(ordner).map((m) => m.id)).toContain("neu");
});

it.each([
  ["eine unbekannte Eigenschaft", "- id: S1\n", "- id: S1\n  fragge: x\n"],
  ["eine doppelte ID", "- id: S2\n", "- id: S1\n"],
  ["eine Antwort ohne Regel", "    - { antwort: ja, status: gruen }\n", ""],
  [
    "Rot ohne Tor",
    "{ antwort: nein, status: rot, tor: go_live }",
    "{ antwort: nein, status: rot }",
  ],
  ["einen unbekannten Profilwert", "ist: [praxis, mvz]", "ist: [praxiss]"],
  ["einen Link ohne HTTPS", 'url: "https://', 'url: "javascript://'],
])("lehnt %s ab", (_, alt, neu) => {
  const ordner = kopie();
  ersetze(join(ordner, "ti-gateway/sicherheit.yaml"), alt, neu);
  expect(() => ladeKatalog(ordner)).toThrow(/Katalog/);
});
