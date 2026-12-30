import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import beispiel from "../beispiele/mvz-blockiert.readiness.json";
import { App } from "./App.tsx";
import { assessmentSchema } from "./engine/assessment.ts";
import { ladeAlle, loesche } from "./zustand/speicher.ts";
import { useStore } from "./zustand/store.ts";

const knopf = (name: string | RegExp) => screen.getByRole("button", { name });
const frage = () => screen.getByRole("heading", { level: 1 });

beforeEach(async () => {
  for (const a of (await ladeAlle()).liste) await loesche(a.id);
  useStore.setState({
    liste: [],
    aktivId: null,
    ansicht: "start",
    frageId: null,
    meldung: null,
  });
});

it("bleibt nach einer Antwort bei der Frage und zeigt die Folge", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(knopf(/Prüfung beginnen.*TI-Gateway/));
  await user.type(screen.getByLabelText("Kunde"), "Praxis Test");
  await user.selectOptions(
    screen.getByLabelText("Heutiger TI-Zugang"),
    "keiner",
  );
  await user.click(knopf("Weiter zu den Fragen"));
  expect(frage()).toHaveTextContent(/Internetanschluss/);
  await user.click(knopf("Nein"));
  expect(frage()).toHaveTextContent(/Internetanschluss/);
  expect(screen.getByText("Blockiert den Go-Live")).toBeVisible();
  await user.click(knopf("Nächste Frage"));
  expect(frage()).toHaveFocus();

  const { liste } = await ladeAlle();
  expect(liste[0]).toMatchObject({
    kunde: "Praxis Test",
    antworten: { T2: "nein" },
  });
});

it("überschreibt beim Öffnen einer Datei keinen anderen Stand", () => {
  const a = assessmentSchema.parse(beispiel);
  const { uebernimm } = useStore.getState();
  uebernimm(a);
  uebernimm(a);
  expect(useStore.getState().liste).toHaveLength(1);
  uebernimm({ ...a, kunde: "Anderer Stand" });
  expect(useStore.getState().liste.map((x) => x.kunde)).toEqual([
    "Anderer Stand (importiert)",
    "MVZ Beispiel",
  ]);
});

it("löscht erst nach Bestätigung", async () => {
  const user = userEvent.setup();
  useStore.getState().uebernimm(assessmentSchema.parse(beispiel));
  useStore.getState().zeige("start");
  render(<App />);
  await user.click(knopf("MVZ Beispiel löschen"));
  expect(screen.getByText("MVZ Beispiel")).toBeVisible();
  await user.click(knopf("MVZ Beispiel endgültig löschen"));
  await vi.waitFor(() => {
    expect(screen.queryByText("MVZ Beispiel")).toBeNull();
  });
});

it("zeigt Fazit und Maßnahmen im Report", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(knopf("Beispiel ansehen"));
  await user.click(knopf("Report"));
  const blatt = screen.getByRole("article");
  expect(blatt).toHaveTextContent(
    "Das Projekt kann starten, der Go-Live ist noch blockiert.",
  );
  expect(within(blatt).getAllByRole("row")).toHaveLength(7);
  expect(blatt).toHaveTextContent("noch eine alte Karte");
});
