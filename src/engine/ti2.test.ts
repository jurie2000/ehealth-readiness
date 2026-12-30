import { resolve } from "node:path";
import { ladeModul } from "../katalog/laden.ts";
import { bewerte, sichtbareFragen } from "./bewerten.ts";

const modul = ladeModul(resolve("katalog/ti-popp-vsdm"));
const profil = {
  einrichtung: "praxis",
  ti_zugang: "kon",
  pvs_betrieb: "lokal",
  leser: ["ehkt"],
  hausbesuche: "nein",
};
const eingabe = (teil: object = {}) => ({
  profil: { ...profil, ...teil },
  termine: { projektstart: "2027-06-01", go_live: "2027-09-01" },
  antworten: {},
});
const ergebnis = (id: string, antwort: "teilweise" | "nein", teil = {}) => {
  const e = eingabe(teil);
  const ja = Object.fromEntries(
    sichtbareFragen(modul, e).map((f) => [f.id, "ja" as const]),
  );
  return bewerte(
    modul,
    { ...e, antworten: { ...ja, [id]: antwort } },
    "2026-12-30",
  ).tore;
};

describe("Modul TI 2.0", () => {
  it("startet nicht ohne Termin des PVS-Herstellers", () => {
    expect(ergebnis("T1", "nein").projektstart.urteil).toBe("nicht_startklar");
    expect(ergebnis("T1", "teilweise").projektstart.urteil).toBe(
      "mit_auflagen",
    );
  });
  it("verlangt PoPP am Konnektor nur, wenn das Kartenterminal die eGK liest", () => {
    expect(ergebnis("T3", "nein").go_live.urteil).toBe("nicht_startklar");
    expect(
      ergebnis("T3", "nein", { leser: ["ehkt", "usb"] }).go_live.urteil,
    ).toBe("nicht_startklar");
    expect(ergebnis("T3", "nein", { leser: ["usb"] }).go_live.urteil).toBe(
      "mit_auflagen",
    );
  });
  it("zeigt Fragen passend zu Zugang, Leser und Hausbesuchen", () => {
    const ids = (teil: object) =>
      sichtbareFragen(modul, eingabe(teil)).map((f) => f.id);
    expect(ids({})).toEqual(expect.arrayContaining(["T3"]));
    for (const id of ["T4", "T5", "T8", "F7"])
      expect(ids({})).not.toContain(id);
    expect(
      ids({ ti_zugang: "gateway", leser: ["usb"], hausbesuche: "ja" }),
    ).toEqual(expect.arrayContaining(["T4", "T8", "F7"]));
  });
});
