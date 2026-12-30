import { resolve } from "node:path";
import blockiert from "../../beispiele/mvz-blockiert.readiness.json";
import klinik from "../../beispiele/klinik-ungeklaert.readiness.json";
import praxis from "../../beispiele/praxis-startklar.readiness.json";
import { assessmentSchema } from "../engine/assessment.ts";
import { bewerte } from "../engine/bewerten.ts";
import { ladeModul } from "../katalog/laden.ts";
import { fazit, quelle } from "../texte.ts";
import { alsMarkdown, maskiere } from "./markdown.ts";

const modul = ladeModul(resolve("katalog/ti-gateway"));
const HEUTE = "2026-12-30";

describe("Drei Beispielkunden", () => {
  it.each([
    ["Praxis", praxis, "startklar", "startklar", 0],
    ["MVZ", blockiert, "startklar", "nicht_startklar", 6],
    ["Klinik", klinik, "klaerung_noetig", "klaerung_noetig", 2],
  ] as const)("%s", (_, datei, start, live, aufgaben) => {
    const a = assessmentSchema.parse(datei);
    const e = bewerte(modul, a, HEUTE);
    expect(e.tore.projektstart.urteil).toBe(start);
    expect(e.tore.go_live.urteil).toBe(live);
    expect(e.aufgaben).toHaveLength(aufgaben);
    expect(e.beantwortet).toBe(e.gesamt);
  });
});

describe("Markdown-Report", () => {
  const a = assessmentSchema.parse(blockiert);
  const report = (kunde: string, notiz = "") => {
    const b = { ...a, kunde, notizen: { S1: notiz } };
    return alsMarkdown(modul, b, bewerte(modul, b, HEUTE), HEUTE);
  };
  it("nennt Fazit, Katalogversion, Prüfdatum und Anteil", () => {
    const text = report("MVZ Beispiel");
    expect(text).toContain(fazit(bewerte(modul, a, HEUTE)));
    expect(text).toContain("Prüfdatum 30.12.2026, Katalog 0.1.0, 33 von 33");
    expect(text).toMatch(
      /\| Rot \| SMC-B .* \| Kunde \| Go-Live \| 16\.03\.2027 \|/,
    );
  });
  it("maskiert Freitext", () => {
    const text = report("<img src=x>", "a | b\n# Titel [x](http://y)");
    expect(text).toContain("\\<img src=x\\>");
    expect(text).toContain("a \\| b \\# Titel \\[x\\]\\(http://y\\)");
  });
  it("lässt harmlosen Text stehen", () => {
    expect(maskiere("Müller & Söhne, Köln.")).toBe("Müller \\& Söhne, Köln.");
  });
});

it("verlinkt gematik-Quellen auf die Fundstelle", () => {
  const f = modul.fragen.find((x) => x.id === "S5");
  expect(f?.quellen.map((q) => quelle(q).url)).toEqual([
    "https://gemspec.gematik.de/docs/gemF/gemF_Personalisierung_HSM-B/gemF_Personalisierung_HSM-B_V1.7.1/#A_27615-02",
  ]);
});
