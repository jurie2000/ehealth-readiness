import { describe, expect, test } from "vitest";
import praxis from "../../tests/daten/praxis.tiv.json";
import { sollplan } from "./sollplan.ts";

type Datei = typeof praxis;
const mit = (aendere: (d: Datei) => void = () => undefined) => {
  const d = structuredClone(praxis);
  aendere(d);
  return sollplan(JSON.stringify(d));
};
const kanten = (r: ReturnType<typeof sollplan>) => {
  if (!r.ok) throw new Error(r.grund);
  return (JSON.parse(r.text) as Datei).topology.edges.map((k) =>
    k.ends.map((e) => `${e.node}.${e.port}`).join(" "),
  );
};

describe("sollplan", () => {
  test("ersetzt den Konnektor durch ein TI-Gateway am Router", () => {
    const r = mit();
    expect(kanten(r)).toEqual([
      "kon.ti erp.ti",
      "kon.lan rt.lan1",
      "sw.p1 rt.lan2",
      "cl.wan rt.lan3",
    ]);
    expect(r.ok && r.name).toBe("Praxis Test (Soll)");
    expect(r.ok && r.text).not.toContain('"vpn"');
  });

  test.each([
    ["ohne Konnektor", "kon", "switch", /keinen Konnektor/],
    ["mit zwei Konnektoren", "sw", "kon", /mehrere/],
    ["ohne Router", "rt", "switch", /nicht an einem Internet-Router/],
  ])("baut nicht um: %s", (_, id, typ, grund) => {
    const r = mit((d) => {
      const n = d.topology.nodes.find((x) => x.id === id);
      if (n) n.type = typ;
    });
    expect(!r.ok && r.grund).toMatch(grund);
  });

  test("lehnt fremde Dateien ab", () => {
    expect(sollplan("{}")).toMatchObject({ ok: false });
  });
});
