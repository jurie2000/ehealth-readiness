import { resolve } from "node:path";
import { ladeModul } from "../katalog/laden.ts";
import { bewerte, sichtbareFragen } from "./bewerten.ts";

const modul = ladeModul(resolve("katalog/fhir-isik"));
const eingabe = (teil: object = {}) => ({
  profil: {
    einrichtung: "klinik",
    pvs_betrieb: "lokal",
    inhalte: ["stammdaten"],
    hl7v2: "nein",
    extern: "nein",
    ...teil,
  },
  termine: { projektstart: "2027-01-15", go_live: "2027-05-31" },
  antworten: {},
});
const ids = (teil?: object) =>
  sichtbareFragen(modul, eingabe(teil)).map((f) => f.id);
const urteile = (id: string, antwort: "teilweise" | "nein", teil?: object) => {
  const e = eingabe(teil);
  const antworten = {
    ...Object.fromEntries(ids(teil).map((i) => [i, "ja" as const])),
    [id]: antwort,
  };
  const { projektstart, go_live } = bewerte(
    modul,
    { ...e, antworten },
    "2026-12-31",
  ).tore;
  return [projektstart.urteil, go_live.urteil];
};

describe("Modul FHIR und ISiK", () => {
  it("fragt nur nach dem, was die Klinik nutzt", () => {
    const immer = ids();
    for (const id of ["T6", "T7", "T8", "T9", "T10", "T11", "T12"])
      expect(immer).not.toContain(id);
    for (const id of ["S4", "S6", "S7", "S8"]) expect(immer).not.toContain(id);
    expect(ids({ inhalte: ["termine"] })).toContain("T7");
    expect(ids({ inhalte: ["apps"] })).toEqual(
      expect.arrayContaining(["T11", "S4"]),
    );
    expect(ids({ hl7v2: "ja" })).toEqual(expect.arrayContaining(["T12", "S6"]));
    expect(ids({ extern: "ja" })).toContain("S7");
    expect(ids({ pvs_betrieb: "cloud" })).toContain("S8");
  });

  it("fragt nach der Pflicht nur bei Krankenhäusern", () => {
    expect(ids()).toEqual(expect.arrayContaining(["T1", "T3", "O1", "O2"]));
    for (const id of ["T1", "T3", "O1", "O2"])
      expect(ids({ einrichtung: "reha" })).not.toContain(id);
  });

  it("blockiert am richtigen Tor", () => {
    expect(urteile("T1", "nein")).toEqual(["startklar", "nicht_startklar"]);
    expect(urteile("T1", "teilweise")).toEqual(["startklar", "mit_auflagen"]);
    expect(urteile("T2", "nein")[0]).toBe("nicht_startklar");
    expect(urteile("S1", "nein")[1]).toBe("nicht_startklar");
    expect(urteile("S8", "nein", { pvs_betrieb: "cloud" })[0]).toBe(
      "nicht_startklar",
    );
  });
});
