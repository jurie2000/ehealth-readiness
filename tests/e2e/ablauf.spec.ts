import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const fehler: string[] = [];
test.beforeEach(async ({ page }) => {
  fehler.length = 0;
  page.on("pageerror", (e) => fehler.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") fehler.push(m.text());
  });
  await page.clock.setFixedTime(new Date("2026-12-30T12:00:00+01:00"));
  await page.goto("/");
});
// Auch eine Verletzung der Content-Security-Policy landet in der Konsole
test.afterEach(() => {
  expect(fehler).toEqual([]);
});

const schritt = (page: Page, name: string) =>
  page
    .getByRole("navigation", { name: "Schritte" })
    .getByRole("button", { name });

test("vom Profil bis zum Report", async ({ page }) => {
  await page
    .getByRole("button", { name: /Prüfung beginnen.*TI-Gateway/ })
    .click();
  await page.getByLabel("Kunde").fill("Praxis Test");
  await page.getByLabel("Einrichtung").selectOption("praxis");
  await page.getByLabel("Heutiger TI-Zugang").selectOption("kon");
  await page.getByLabel("Betrieb von PVS oder KIS").selectOption("lokal");
  await page.getByLabel("E-Rezept").check();
  await page.getByLabel("Projektstart").fill("2027-02-15");
  await page.getByLabel("Go-Live").fill("2027-04-15");
  await page.getByRole("button", { name: "Weiter zu den Fragen" }).click();

  const weiter = page.getByRole("button", { name: "Nächste Frage" });
  const titel = page.getByRole("heading", { level: 1 });
  for (;;) {
    const text = await titel.innerText();
    const smcb = text.includes("freigeschaltete SMC-B");
    await page
      .getByRole("group", { name: text })
      .getByRole("button")
      .nth(smcb ? 1 : 0)
      .click();
    if (!(await weiter.isVisible())) break;
    await weiter.click();
    await expect(titel).not.toHaveText(text);
  }
  await page.getByRole("button", { name: "Ergebnis ansehen" }).click();
  await expect(titel).toHaveText(
    "Das Projekt kann starten, der Go-Live ist noch blockiert.",
  );
  await expect(page.getByText("Spätestens 16.03.2027")).toBeVisible();

  await page.getByRole("button", { name: "Report ansehen" }).click();
  await expect(page.getByRole("article")).toContainText("Praxis Test");
  const [md] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Markdown speichern" }).click(),
  ]);
  expect(md.suggestedFilename()).toBe("praxis-test-2026-12-30.md");

  await page.reload();
  await page.getByRole("button", { name: "Praxis Test öffnen" }).click();
  await schritt(page, "Ergebnis").click();
  await expect(titel).toContainText("noch blockiert");
});

test("Netzplan belegt das Profil vor", async ({ page }) => {
  await page
    .getByRole("button", { name: /Prüfung beginnen.*TI-Gateway/ })
    .click();
  await page.getByLabel("Standorte").fill("3");
  await page
    .getByLabel("Netzplan einlesen")
    .setInputFiles("tests/daten/mvz.tiv.json");
  await expect(page.getByRole("alert")).toContainText("MVZ Musterstadt");
  await expect(page.getByLabel("Einrichtung")).toHaveValue("mvz");
  await expect(page.getByLabel("Heutiger TI-Zugang")).toHaveValue("kon");
  await expect(page.getByLabel("Standorte")).toHaveValue("3");
  await expect(page.getByRole("alert")).toContainText(
    "deine Angabe bleibt: Standorte",
  );
});

test("Soll-Plan aus dem Netzplan", async ({ page }) => {
  await page.getByRole("button", { name: "Beispiel ansehen" }).click();
  await schritt(page, "Ergebnis").click();
  const [datei] = await Promise.all([
    page.waitForEvent("download"),
    page
      .getByLabel("Ist-Plan wählen")
      .setInputFiles("tests/daten/praxis.tiv.json"),
  ]);
  expect(datei.suggestedFilename()).toContain("-soll.tiv.json");
  expect(readFileSync(await datei.path(), "utf8")).toContain('"gateway"');
});

test("Datei speichern, löschen und wieder öffnen", async ({ page }) => {
  await page.getByRole("button", { name: "Beispiel ansehen" }).click();
  const [datei] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Datei speichern" }).click(),
  ]);
  const inhalt = readFileSync(await datei.path());
  await page.getByRole("button", { name: /Startseite/ }).click();
  await page.getByRole("button", { name: "MVZ Beispiel löschen" }).click();
  await page
    .getByRole("button", { name: "MVZ Beispiel endgültig löschen" })
    .click();
  await expect(page.getByText("MVZ Beispiel")).toHaveCount(0);

  await page.getByLabel("Datei öffnen").setInputFiles({
    name: "mvz.readiness.json",
    mimeType: "application/json",
    buffer: inhalt,
  });
  await schritt(page, "Report").click();
  await expect(page.getByRole("article")).toContainText("MVZ Beispiel");
});

for (const breite of [390, 1360])
  test(`barrierefrei und ohne seitliches Scrollen bei ${breite} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: breite, height: 900 });
    const pruefe = async (name: string) => {
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => [name, v.id, v.nodes[0]?.html])).toEqual([]);
      const ueber = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(ueber, name).toBeLessThanOrEqual(0);
      if (process.env["BILDER"])
        await page.screenshot({
          path: `${process.env["BILDER"]}/${name}-${breite}.png`,
          fullPage: true,
        });
    };
    await page.getByRole("button", { name: "Beispiel ansehen" }).click();
    for (const name of ["Profil", "Fragen", "Ergebnis", "Report"]) {
      await schritt(page, name).click();
      await pruefe(name);
    }
    await page.getByRole("button", { name: /Startseite/ }).click();
    await pruefe("Start");
  });
