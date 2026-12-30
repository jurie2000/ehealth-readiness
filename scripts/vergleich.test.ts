import { ohneRevision, vergleiche } from "./vergleich.ts";

const beleg = {
  id: "A_23370-01",
  dokument: "gemF_TI-Gateway",
  version: "1.8.0",
};
const antwort = (afo_id: string, dokument: string, version: string) => ({
  text: JSON.stringify({
    treffer: [{ afo_id, quelle: { dokument, version } }],
  }),
  fehler: false,
});

it("fragt nach der höchsten Revision", () => {
  expect(ohneRevision("A_23370-01")).toBe("A_23370");
  expect(ohneRevision("TIP1-A_5390-01")).toBe("TIP1-A_5390");
  expect(ohneRevision("A_23243")).toBe("A_23243");
});
it("meldet nichts, wenn der Beleg aktuell ist", () => {
  expect(
    vergleiche(beleg, antwort("A_23370-01", "gemF_TI-Gateway", "1.8.0")),
  ).toEqual([]);
});
it("meldet neue Revision und neue Version", () => {
  expect(
    vergleiche(beleg, antwort("A_23370-02", "gemF_TI-Gateway", "1.9.0")),
  ).toEqual([
    "neue Revision A_23370-02",
    "gemF_TI-Gateway jetzt in Version 1.9.0",
  ]);
});
it("unterscheidet entfallene Anforderung und Störung", () => {
  expect(
    vergleiche(beleg, { text: "Keine Fundstelle: …", fehler: true }),
  ).toHaveLength(1);
  expect(() =>
    vergleiche(beleg, { text: "Datenbank weg", fehler: true }),
  ).toThrow(/Datenbank weg/);
});
