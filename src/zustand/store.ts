import module from "virtual:katalog";
import { create } from "zustand";
import { FORMAT, type Assessment } from "../engine/assessment.ts";
import { sichtbareFragen } from "../engine/bewerten.ts";
import type { Antwort, Modul } from "../katalog/schema.ts";
import { ladeAlle, loesche, speichere } from "./speicher.ts";

export type Ansicht = "start" | "profil" | "fragen" | "ergebnis" | "report";

interface Zustand {
  liste: Assessment[];
  aktivId: string | null;
  ansicht: Ansicht;
  frageId: string | null;
  meldung: string | null;
  speicherfehler: boolean;
  lade: () => Promise<void>;
  neu: (modulId: string) => void;
  oeffne: (id: string) => void;
  uebernimm: (a: Assessment) => void;
  entferne: (id: string) => void;
  aendere: (teil: Partial<Assessment>) => void;
  antworte: (frageId: string, antwort: Antwort) => void;
  zeige: (ansicht: Ansicht, frageId?: string) => void;
  melde: (meldung: string | null) => void;
}

const jetzt = () => new Date().toISOString();

export const modulVon = (a: Assessment): Modul => {
  const m = module.find((x) => x.id === a.modul);
  if (!m) throw new Error(`Modul ${a.modul} fehlt`);
  return m;
};

export const useStore = create<Zustand>()((set, get) => {
  const sichere = (a: Assessment) => {
    speichere(a).then(
      () => {
        set({ speicherfehler: false });
      },
      () => {
        set({ speicherfehler: true });
      },
    );
  };
  const oeffneNeu = (a: Assessment, ansicht: Ansicht, meldung?: string) => {
    set((s) => ({
      liste: [a, ...s.liste],
      aktivId: a.id,
      ansicht,
      frageId: null,
      meldung: meldung ?? null,
    }));
    sichere(a);
  };

  return {
    liste: [],
    aktivId: null,
    ansicht: "start",
    frageId: null,
    meldung: null,
    speicherfehler: false,

    lade: async () => {
      try {
        const { liste, unlesbar } = await ladeAlle();
        // Assessments eines entfernten Moduls bleiben gespeichert, werden aber nicht gezeigt
        const bekannt = liste.filter((a) =>
          module.some((m) => m.id === a.modul),
        );
        const verborgen = unlesbar + liste.length - bekannt.length;
        set((s) => ({
          liste: [
            ...s.liste,
            ...bekannt.filter((a) => !s.liste.some((x) => x.id === a.id)),
          ].sort((a, b) => b.geaendertAm.localeCompare(a.geaendertAm)),
          ...(verborgen
            ? {
                meldung: `${verborgen} gespeicherte Prüfung(en) kann diese Version nicht öffnen.`,
              }
            : {}),
        }));
      } catch {
        set({ speicherfehler: true });
      }
    },

    neu: (modulId) => {
      const m = module.find((x) => x.id === modulId);
      if (!m) return;
      oeffneNeu(
        {
          format: FORMAT,
          schemaVersion: 1,
          id: crypto.randomUUID(),
          modul: m.id,
          katalogVersion: m.version,
          geaendertAm: jetzt(),
          kunde: "",
          termine: { projektstart: "", go_live: "" },
          profil: {},
          antworten: {},
          notizen: {},
        },
        "profil",
      );
    },

    oeffne: (id) => {
      const a = get().liste.find((x) => x.id === id);
      if (!a) return;
      const m = modulVon(a);
      set({
        aktivId: id,
        ansicht: a.kunde ? "fragen" : "profil",
        frageId: null,
        meldung:
          a.katalogVersion === m.version
            ? null
            : `Der Katalog wurde von ${a.katalogVersion} auf ${m.version} aktualisiert. Bitte prüfe die Antworten.`,
      });
    },

    uebernimm: (a) => {
      const vorhanden = get().liste.find((x) => x.id === a.id);
      if (!vorhanden) {
        oeffneNeu(a, "fragen");
        get().oeffne(a.id);
      } else if (JSON.stringify(vorhanden) === JSON.stringify(a)) {
        get().oeffne(a.id);
      } else {
        // Nie überschreiben: beide Stände bleiben erhalten
        oeffneNeu(
          {
            ...a,
            id: crypto.randomUUID(),
            kunde: `${a.kunde} (importiert)`.slice(0, 200),
          },
          "fragen",
          "Diese Prüfung gab es schon mit einem anderen Stand. Beide sind gespeichert.",
        );
      }
    },

    entferne: (id) => {
      loesche(id).then(
        () => {
          set((s) => ({ liste: s.liste.filter((a) => a.id !== id) }));
        },
        () => {
          set({ speicherfehler: true });
        },
      );
    },

    aendere: (teil) => {
      const alt = get().liste.find((x) => x.id === get().aktivId);
      if (!alt) return;
      const a = {
        ...alt,
        ...teil,
        katalogVersion: modulVon(alt).version,
        geaendertAm: jetzt(),
      };
      set((s) => ({ liste: s.liste.map((x) => (x.id === a.id ? a : x)) }));
      sichere(a);
    },

    antworte: (frageId, antwort) => {
      const a = get().liste.find((x) => x.id === get().aktivId);
      if (!a) return;
      const { [frageId]: bisher, ...rest } = a.antworten;
      // Zweiter Klick auf dieselbe Antwort nimmt sie zurück
      get().aendere({
        antworten: bisher === antwort ? rest : { ...rest, [frageId]: antwort },
      });
    },

    zeige: (ansicht, frageId) => {
      set((s) => ({
        ansicht,
        frageId: frageId ?? s.frageId,
        ...(ansicht === "start" ? { meldung: null } : {}),
      }));
    },
    melde: (meldung) => {
      set({ meldung });
    },
  };
});

export const alleModule = module;

/** Die gewählte Frage oder die erste offene, falls die gewählte nicht (mehr) sichtbar ist. */
export function aktuelleFrage(a: Assessment, frageId: string | null): number {
  const fragen = sichtbareFragen(modulVon(a), a);
  const gewaehlt = fragen.findIndex((f) => f.id === frageId);
  if (gewaehlt >= 0) return gewaehlt;
  const offen = fragen.findIndex((f) => !Object.hasOwn(a.antworten, f.id));
  return Math.max(0, offen);
}
