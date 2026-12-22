import { expect, test } from "@playwright/test";

test.use({ timezoneId: "UTC" });

test("Framtid-2 viser daterte aktiviteter i kalenderen og husker visningen per scenario", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-22T12:00:00Z"));
  await page.goto("/minaktivitetsplan/?spor=framtid2&scenario=aktiviteter&demo=av");

  const liste = page.getByRole("radio", { name: "Liste", exact: true });
  const kalender = page.getByRole("radio", { name: "Kalender", exact: true });
  await expect(liste).toBeChecked();
  await expect(page.getByRole("heading", { name: "Søke på 3 jobber i uka" })).toBeVisible();
  await kalender.click();

  const mote = page.getByRole("button", { name: /Avklaringssamtale/ });
  const cv = page.getByRole("button", { name: /Oppdatere CV og LinkedIn-profil/ }).first();
  await expect(mote).toBeVisible();
  await expect(cv).toBeVisible();
  await expect(page.getByRole("heading", { name: "Trenger din vurdering" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Søke på 3 jobber i uka" })).toHaveCount(0);

  await mote.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Avklaringssamtale");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);

  await page.getByRole("button", { name: "Neste uke", exact: true }).click();
  await expect(mote).toHaveCount(0);
  await expect(cv).toBeVisible();
  await page.getByRole("radio", { name: "Dag", exact: true }).click();
  await expect(page.getByRole("button", { name: "Neste dag", exact: true })).toBeVisible();

  await page.reload();
  await expect(kalender).toBeChecked();
  await expect(mote).toBeVisible();
  await liste.click();
  await expect(page.getByRole("region", { name: "Aktiviteter over tid" })).toBeVisible();

  await kalender.click();
  await page.goto("/minaktivitetsplan/?spor=framtid2&scenario=tom&demo=av");
  await expect(liste).toBeChecked();
  await kalender.click();
  await expect(page.getByRole("button", { name: "Neste uke", exact: true })).toBeVisible();
  await expect(mote).toHaveCount(0);
});

test("Framtid-2 lagrer en åpen gjentakende egenaktivitet på valgte dager med klokkeslett", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-22T12:00:00Z"));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/minaktivitetsplan/?spor=framtid2&scenario=tom&demo=av&nullstill=1");

  await page.getByRole("button", { name: "Legg til aktivitet" }).click();
  await page.getByRole("button", { name: "Jobbrettet egenaktivitet", exact: true }).click();

  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Jobbrettet egenaktivitet" })).toBeVisible();
  await dialog.getByLabel("Navn på aktiviteten").fill("Egenaktivitet kalender");
  await dialog.getByLabel("Fra dato").fill("23.12.2026");
  await expect(dialog.getByRole("group", { name: "Velg hvilke ukedager du gjør aktiviteten" })).toBeVisible();
  await dialog.getByRole("checkbox", { name: "Onsdag" }).check();
  await dialog.getByRole("checkbox", { name: "Fredag" }).check();
  await dialog.getByLabel("Fra klokkeslett (valgfritt)").fill("09:30");
  await dialog.getByRole("button", { name: "Lagre" }).click();

  await page.getByRole("button", { name: "Legg til aktivitet" }).click();
  await page.getByRole("button", { name: "Jobbrettet egenaktivitet", exact: true }).click();
  const untimedDialog = page.getByRole("dialog");
  await untimedDialog.getByLabel("Navn på aktiviteten").fill("Aktivitet uten klokkeslett");
  await untimedDialog.getByLabel("Fra dato").fill("23.12.2026");
  await untimedDialog.getByRole("button", { name: "Lagre" }).click();

  const kalender = page.getByRole("radio", { name: "Kalender", exact: true });
  await kalender.click();
  const aktivitet = page.getByRole("button", { name: "Egenaktivitet kalender, Kl. 09:30", exact: true });
  const onsdag = page.getByRole("region", { name: /onsdag.*23.*desember.*2026/i });
  await expect(aktivitet).toHaveCount(2);
  await expect(onsdag.getByRole("heading", { name: "Med klokkeslett" })).toBeVisible();
  await expect(onsdag.getByRole("heading", { name: "Uten klokkeslett" })).toBeVisible();
  await expect(onsdag.getByRole("button", { name: "Egenaktivitet kalender, Kl. 09:30", exact: true })).toHaveCount(1);
  await expect(onsdag.getByRole("button", { name: "Aktivitet uten klokkeslett", exact: true })).toHaveCount(1);
  await page.reload();
  await expect(kalender).toBeChecked();
  await expect(aktivitet).toHaveCount(2);
  await expect(onsdag.getByRole("button", { name: "Aktivitet uten klokkeslett", exact: true })).toHaveCount(1);

  await page.getByRole("radio", { name: "Dag", exact: true }).click();
  await page.getByRole("button", { name: "Neste dag", exact: true }).click();
  await expect(page.getByRole("heading", { name: /onsdag.*23.*desember.*2026/i })).toBeVisible();
  await expect(onsdag.getByRole("button", { name: "Egenaktivitet kalender, Kl. 09:30", exact: true })).toHaveCount(1);
  await expect(onsdag.getByRole("heading", { name: "Med klokkeslett" })).toBeVisible();
  await expect(onsdag.getByRole("heading", { name: "Uten klokkeslett" })).toBeVisible();

  await page.getByRole("button", { name: "Neste dag", exact: true }).click();
  await expect(page.getByRole("heading", { name: /torsdag.*24.*desember.*2026/i })).toBeVisible();
  await expect(aktivitet).toHaveCount(0);

  await page.getByRole("button", { name: "Neste dag", exact: true }).click();
  await expect(page.getByRole("heading", { name: /fredag.*25.*desember.*2026/i })).toBeVisible();
  await expect(aktivitet).toHaveCount(1);
  await page.getByRole("radio", { name: "Uke", exact: true }).click();
  await page.getByRole("button", { name: "Neste uke", exact: true }).click();
  await expect(aktivitet).toHaveCount(2);
});
