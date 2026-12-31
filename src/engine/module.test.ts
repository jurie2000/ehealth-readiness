import katalog from "virtual:katalog";
import { bewerte, sichtbareFragen } from "./bewerten.ts";

describe.each(katalog.map((m) => [m.id, m] as const))(
  "Modul %s",
  (_, modul) => {
    // Jedes Profilfeld auf jeden Wert: so erscheinen möglichst viele Fragen
    const profil = Object.fromEntries(
      modul.profil.flatMap((f) =>
        "optionen" in f ? [[f.id, f.optionen.map((o) => o.wert)]] : [],
      ),
    );
    const eingabe = {
      profil,
      termine: { projektstart: "2027-02-01", go_live: "2027-05-01" },
      antworten: {},
    };
    const fragen = sichtbareFragen(modul, eingabe);

    it("ist mit lauter Ja startklar und ohne Antworten ungeklärt", () => {
      const antworten = Object.fromEntries(
        fragen.map((f) => [f.id, "ja" as const]),
      );
      const gut = bewerte(modul, { ...eingabe, antworten }, "2026-12-31").tore;
      expect(gut.projektstart.urteil).toBe("startklar");
      expect(gut.go_live.urteil).toBe("startklar");
      expect(bewerte(modul, eingabe, "2026-12-31").beantwortet).toBe(0);
    });

    it("zeigt ohne Profil jede Frage, die nichts voraussetzt", () => {
      const ohne = sichtbareFragen(modul, { ...eingabe, profil: {} });
      expect(ohne.length).toBeGreaterThanOrEqual(
        modul.fragen.filter((f) => !f.sichtbar_wenn).length,
      );
    });
  },
);
