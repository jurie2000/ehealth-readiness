import { resolve } from "node:path";
import { ladeModul } from "../katalog/laden.ts";
import type { Assessment } from "./assessment.ts";
import { bewerte, sichtbareFragen } from "./bewerten.ts";

const modul = ladeModul(resolve("katalog/ti-gateway"));
const HEUTE = "2026-12-30";
type Eingabe = Pick<Assessment, "profil" | "termine" | "antworten">;
const eingabe = (teil: Partial<Eingabe> = {}): Eingabe => ({
  profil: {
    einrichtung: "mvz",
    ti_zugang: "kon",
    pvs_betrieb: "lokal",
    anwendungen: ["kim"],
  },
  termine: { projektstart: "2027-01-18", go_live: "2027-04-15" },
  antworten: {},
  ...teil,
});
const alleJa = (e = eingabe()) => ({
  ...e,
  antworten: Object.fromEntries(
    sichtbareFragen(modul, e).map((f) => [f.id, "ja" as const]),
  ),
});
const mit = (antworten: Eingabe["antworten"], e = eingabe()) => {
  const basis = alleJa(e);
  return bewerte(
    modul,
    { ...basis, antworten: { ...basis.antworten, ...antworten } },
    HEUTE,
  );
};
const ids = (e: Eingabe) => sichtbareFragen(modul, e).map((f) => f.id);

describe("Urteil je Tor", () => {
  it("ist startklar, wenn alles erfüllt ist", () => {
    const e = mit({});
    expect(e.tore.projektstart.urteil).toBe("startklar");
    expect(e.tore.go_live.urteil).toBe("startklar");
    expect(e.aufgaben).toEqual([]);
  });
  it("sperrt mit einem Go-Live-Blocker nur den Go-Live", () => {
    const e = mit({ S1: "teilweise" });
    expect(e.tore.projektstart.urteil).toBe("startklar");
    expect(e.tore.go_live.urteil).toBe("nicht_startklar");
  });
  it("sperrt mit einem Start-Blocker beide Tore", () => {
    const e = mit({ O1: "nein" });
    expect(e.tore.projektstart.urteil).toBe("nicht_startklar");
    expect(e.tore.go_live.urteil).toBe("nicht_startklar");
  });
  it("verlangt Klärung, wenn eine offene Frage ein Blocker sein kann", () => {
    expect(mit({ F1: "weiss_nicht" }).tore.go_live.urteil).toBe(
      "klaerung_noetig",
    );
    expect(mit({ F5: "weiss_nicht" }).tore.go_live.urteil).toBe("mit_auflagen");
  });
  it("wertet unbeantwortete Fragen nie als erfüllt", () => {
    const e = bewerte(modul, eingabe(), HEUTE);
    expect(e.tore.projektstart.urteil).toBe("klaerung_noetig");
    expect(e.beantwortet).toBe(0);
    expect(e.bereiche.every((b) => b.status === "ungeklaert")).toBe(true);
  });
  it("behandelt eine Antwort, die es für die Frage nicht gibt, als offen", () => {
    const e = mit({ T1: "teilweise" });
    expect(e.fragen.find((f) => f.frage.id === "T1")?.status).toBe(
      "ungeklaert",
    );
  });
});

describe("Gerätekarten (T10)", () => {
  const status = (go_live: string) =>
    mit(
      { T10: "nein" },
      eingabe({ termine: { projektstart: "", go_live } }),
    ).fragen.find((f) => f.frage.id === "T10")?.status;
  it.each([
    ["2027-03-31", "gelb"],
    ["2027-04-01", "rot"],
    ["", "rot"],
  ])("Go-Live „%s“ ergibt %s", (go_live, erwartet) => {
    expect(status(go_live)).toBe(erwartet);
  });
});

describe("Sichtbarkeit", () => {
  it("zeigt Fragen nur passend zum Profil", () => {
    const klinik = ids(
      eingabe({
        profil: {
          einrichtung: "klinik",
          ti_zugang: "keiner",
          pvs_betrieb: "cloud",
          anwendungen: ["erezept"],
        },
      }),
    );
    expect(klinik).toContain("T12");
    for (const id of ["T1", "S9", "F4", "O5", "O7", "O8"])
      expect(klinik).not.toContain(id);
  });
  it("zeigt bei leerem Profil alle Fragen", () => {
    expect(ids(eingabe({ profil: {} }))).toHaveLength(34);
    expect(ids(eingabe({ profil: { anwendungen: [] } }))).toHaveLength(34);
  });
  it("lässt Antworten verborgener Fragen außer Acht", () => {
    expect(mit({ T12: "nein" }).tore.projektstart.urteil).toBe("startklar");
  });
});

describe("Maßnahmenplan", () => {
  it("rechnet den spätesten Beginn aus Termin minus Vorlauf", () => {
    const [x] = mit({ S1: "nein" }).aufgaben;
    expect(x?.spaetesterBeginn).toBe("2027-03-16");
    expect(x?.gefaehrdet).toBe(false);
  });
  it("meldet einen gefährdeten Termin", () => {
    const [x] = mit({ T6: "teilweise" }).aufgaben;
    expect(x?.spaetesterBeginn).toBe("2026-12-07");
    expect(x?.gefaehrdet).toBe(true);
  });
  it("sortiert nach Tor, Status und spätestem Beginn", () => {
    const e = mit({
      F5: "nein",
      T10: "nein",
      S1: "nein",
      F1: "weiss_nicht",
      O1: "teilweise",
    });
    expect(e.aufgaben.map((x) => x.frage.id)).toEqual([
      "O1",
      "S1",
      "T10",
      "F1",
      "F5",
    ]);
  });
  it("kommt ohne Termine aus", () => {
    const e = mit(
      { S1: "nein" },
      eingabe({ termine: { projektstart: "", go_live: "" } }),
    );
    expect(e.aufgaben[0]?.spaetesterBeginn).toBeUndefined();
    expect(e.aufgaben[0]?.gefaehrdet).toBe(false);
  });
});
