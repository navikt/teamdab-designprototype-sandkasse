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
