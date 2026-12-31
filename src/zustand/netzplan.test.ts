import { describe, expect, test } from "vitest";
import mvz from "../../tests/daten/mvz.tiv.json";
import { alleModule } from "./store.ts";
import { belegeVor, liesNetzplan, type Profilwerte } from "./netzplan.ts";

type Datei = typeof mvz;
const mit = (aendere: (d: Datei) => void) => {
  const d = structuredClone(mvz);
  aendere(d);
  return liesNetzplan(JSON.stringify(d));
};
const werte = (aendere: (d: Datei) => void = () => undefined): Profilwerte => {
  const r = mit(aendere);
  if (!r.ok) throw new Error(r.grund);
  return r.werte;
};
const felder = (id: string) =>
  alleModule.find((m) => m.id === id)?.profil ?? [];
const geraet = (d: Datei, id: string) => {
  const n = d.topology.nodes.find((x) => x.id === id);
  if (!n) throw new Error(id);
  return n;
};

describe("liesNetzplan", () => {
  test("leitet das Profil aus dem Plan ab", () => {
    expect(werte()).toEqual({
      einrichtung: "mvz",
      standorte: "2",
      kartenterminals: "2",
      ti_zugang: "kon",
      pvs_name: "Muster-PVS 5.1",
      pvs_betrieb: "lokal",
      leser: ["ehkt"],
      anwendungen: ["kim", "erezept"],
    });
  });

  test("erkennt gehosteten Konnektor, Gateway und Cloud", () => {
    expect(werte((d) => (geraet(d, "kon").position.x = 1300)).ti_zugang).toBe(
      "kon_gehostet",
    );
    expect(werte((d) => (geraet(d, "kon").type = "gateway")).ti_zugang).toBe(
      "gateway",
    );
    expect(werte((d) => (geraet(d, "srv").type = "cloud")).pvs_betrieb).toBe(
      "cloud",
    );
  });

  test("lässt offen, was der Plan nicht eindeutig sagt", () => {
    const beide = werte((d) => {
      geraet(d, "kt1").type = "gateway";
      geraet(d, "srv").type = "mobil";
    });
    expect(beide).not.toHaveProperty("ti_zugang");
    expect(beide).not.toHaveProperty("pvs_betrieb");
    const leer = werte((d) => {
      d.topology.nodes = [];
      d.topology.edges = [];
      d.topology.zones = [];
    });
    expect(leer).toEqual({});
  });

  test.each([
    ["kein JSON", "{", /kein gültiges JSON/],
    ["fremde Datei", '{"format":"x"}', /kein Netzplan/],
    ["null", "null", /kein Netzplan/],
    [
      "neuere Version",
      JSON.stringify({ ...mvz, schemaVersion: 2 }),
      /nicht kennt/,
    ],
    [
      "ohne Topologie",
      JSON.stringify({ ...mvz, topology: undefined }),
      /beschädigt/,
    ],
  ])("lehnt ab: %s", (_, text, grund) => {
    const r = liesNetzplan(text);
    expect(r).toMatchObject({ ok: false });
    expect(!r.ok && r.grund).toMatch(grund);
  });
});

describe("belegeVor", () => {
  test("füllt nur Felder des Moduls und behält eigene Angaben", () => {
    const r = belegeVor(
      felder("ti-popp-vsdm"),
      { standorte: "3", einrichtung: "mvz" },
      werte(),
    );
    expect(r.profil).toEqual({
      einrichtung: "mvz",
      standorte: "3",
      ti_zugang: "kon",
      pvs_name: "Muster-PVS 5.1",
      pvs_betrieb: "lokal",
      leser: ["ehkt"],
    });
    expect(r.behalten).toEqual(["Standorte"]);
    expect(r.uebernommen).toHaveLength(4);
  });

  test("kennt Reha-Kliniken nur dort, wo das Modul sie kennt", () => {
    const reha = { einrichtung: "reha" };
    expect(belegeVor(felder("fhir-isik"), {}, reha).profil).toEqual(reha);
    expect(belegeVor(felder("ti-gateway"), {}, reha).profil).toEqual({
      einrichtung: "klinik",
    });
  });

  test("übernimmt keine Werte, die das Modul nicht kennt", () => {
    const r = belegeVor(
      felder("ti-gateway"),
      {},
      {
        einrichtung: "raumschiff",
        anwendungen: ["kim", "xy"],
      },
    );
    expect(r.profil).toEqual({ anwendungen: ["kim"] });
  });
});
