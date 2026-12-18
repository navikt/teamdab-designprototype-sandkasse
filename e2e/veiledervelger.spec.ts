import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/personprofil/?spor=naavaerende&scenario=tom&demo=av");
  await page.getByRole("button", { name: "Legg til aktivitet", exact: true }).click();
  await page.getByRole("button", { name: "Møte med NAV", exact: true }).click();
});

test("selection after a search with no hits cannot leave search text as a selected value", async ({ page }) => {
  const field = page.getByRole("combobox", { name: "Veileder", exact: true });
  await field.click();
  await page.getByRole("option", { name: "Skarp Balanse", exact: false }).click();
  await expect(field).toHaveAttribute("aria-expanded", "false");

  await field.click();
  await field.fill("zzzzingen");
  await expect(page.getByText("Ingen søketreff", { exact: true })).toBeVisible();
  await page.getByRole("option", { name: "Skarp Balanse", exact: true }).click();
  await expect(field).toHaveValue("");
  await expect(page.getByRole("listbox").getByRole("option", { selected: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Fjern valgt veileder", exact: true })).toHaveCount(0);

  await page.getByRole("option", { name: /Skarp Balanse/ }).click();
  await expect(field).toHaveAttribute("aria-expanded", "false");
  await expect(field).toHaveValue("");
  await field.click();
  await expect(page.getByRole("option", { name: "Skarp Balanse", exact: true, selected: true })).toBeVisible();
});

test("Escape and blur discard a search without changing the selected advisor", async ({ page }) => {
  const field = page.getByRole("combobox", { name: "Veileder", exact: true });
  const dialog = page.getByRole("dialog", { name: "Møte med Nav", exact: true });
  await field.click();
  await field.fill("zzzzingen");
  await field.press("Escape");
  await expect(dialog).toBeVisible();
  await expect(field).toHaveAttribute("aria-expanded", "false");
  await expect(field).toHaveValue("");

  await field.click();
  await expect(page.getByRole("option", { name: "Trygg Kompass", selected: true })).toBeVisible();
  await field.fill("zzzzingen");
  await page.getByRole("textbox", { name: "Tema for møtet (obligatorisk)", exact: true }).click();
  await expect(field).toHaveAttribute("aria-expanded", "false");
  await expect(field).toHaveValue("");
  await field.click();
  await expect(page.getByRole("option", { name: "Trygg Kompass", selected: true })).toBeVisible();
  await expect(page.getByText("Ingen søketreff", { exact: true })).not.toBeVisible();
});

test("office defaults, Nav-wide search, keyboard selection and exclusion work together", async ({ page }) => {
  const field = page.getByRole("combobox", { name: "Veileder", exact: true });
  await field.click();
  await expect(page.getByRole("listbox").getByRole("option")).toHaveCount(9);
  await field.fill("gl");
  await expect(page.getByRole("listbox").getByRole("option")).toHaveCount(9);
  await expect(page.getByText("Skriv minst 3 tegn for å søke blant alle veiledere")).toBeVisible();
  await field.fill("bølge glad");
  await expect(page.getByRole("option", { name: /Glad Bølge.*TEST0100/ })).toBeVisible();
  await field.fill("TEST0100");
  await page.getByRole("option", { name: /Glad Bølge.*TEST0100/ }).click();
  await expect(field).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByText("Glad Bølge", { exact: true }).filter({ visible: true })).toBeVisible();

  await field.click();
  await field.fill("zzzzingen");
  await expect(page.getByText("Ingen søketreff", { exact: true })).toBeVisible();
  await field.press("ArrowDown");
  await field.press("Enter");
  await expect(field).toHaveValue("");
  await expect(page.getByRole("listbox").getByRole("option", { selected: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Fjern valgt veileder", exact: true })).toHaveCount(0);
  await field.press("Escape");

  await field.fill("TEST0100");
  await field.press("End");
  await field.press("Enter");
  await expect(field).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByText("Glad Bølge", { exact: true }).filter({ visible: true })).toBeVisible();
  await page.getByRole("button", { name: "Legg til deltaker", exact: true }).click();
  await page.getByRole("menuitem", { name: "Veileder", exact: true }).click();
  const second = page.getByRole("combobox", { name: "Veileder 2", exact: true });
  await second.fill("TEST0100");
  await expect(page.getByText("Ingen søketreff", { exact: true })).toBeVisible();
  await expect(page.getByRole("option", { name: /Glad Bølge/ })).toHaveCount(0);
});

test("deselecting and removing participant rows never opens a different advisor list", async ({ page }) => {
  const field = page.getByRole("combobox", { name: "Veileder", exact: true });
  await field.click();
  await field.fill("zzzzingen");
  await expect(page.getByRole("button", { name: "Fjern valgt veileder", exact: true })).toHaveCount(0);
  await page.getByRole("option", { name: "Trygg Kompass", exact: true, selected: true }).click();
  await field.press("Escape");
  await expect(field).toBeFocused();
  await expect(field).toHaveValue("");
  await expect(field).toHaveAttribute("aria-expanded", "false");
  await expect(field).toHaveAttribute("placeholder", "Søk på navn eller Nav-ident");
  await field.press("Enter");
  await expect(page.getByRole("heading", { name: "For å gå videre må du rette opp følgende:" })).toHaveCount(0);

  await field.click();
  await field.fill("TEST");
  await expect(page.getByText("Viser de 10 første treffene. Skriv mer for å snevre inn.")).toBeVisible();
  await expect(page.getByRole("listbox").getByRole("option")).toHaveCount(10);
  await field.press("ArrowDown");
  await field.press("Enter");
  await expect(field).toHaveAttribute("aria-expanded", "false");

  const add = page.getByRole("button", { name: "Legg til deltaker", exact: true });
  for (const [rolle, fjern] of [["Veileder", "Fjern veileder 2"], ["Tolk", "Fjern deltaker 1"]]) {
    for (let i = 0; i < 2; i++) {
      await add.click();
      await page.getByRole("menuitem", { name: rolle, exact: true }).click();
      await page.getByRole("button", { name: fjern, exact: true }).click();
      await expect(add).toBeFocused();
      await expect(field).toHaveAttribute("aria-expanded", "false");
    }
  }
});

test("deltakertabellen viser ett virksomhetsfelt så lenge raden har en relevant rolle", async ({ page }) => {
  const tabell = page.getByRole("table", { name: "Deltakere" });
  await expect(tabell.getByRole("columnheader", { name: "Navn" })).toBeVisible();
  await expect(tabell.getByRole("columnheader", { name: "Roller" })).toBeVisible();
  await page.getByRole("button", { name: "Legg til deltaker", exact: true }).click();
  await page.getByRole("menuitem", { name: "Tolk", exact: true }).click();

  const rad = tabell.getByRole("row", { name: "Deltaker 1" });
  await expect(rad.getByRole("textbox", { name: "Deltakers navn" })).toBeFocused();
  const virksomhet = rad.getByRole("textbox", { name: "Virksomhet (Navn eller org.nummer) for deltaker 1" });
  const leggTilRolle = rad.getByRole("button", { name: "Legg til rolle for deltaker 1" });
  await expect(virksomhet).toHaveCount(0);

  await leggTilRolle.click();
  await page.getByRole("menuitem", { name: "Mentor/Fadder", exact: true }).click();
  await virksomhet.fill("Eksempelbedrift");
  await virksomhet.press("Enter");
  await expect(page.getByRole("link", { name: "Du må fylle ut navn på deltakeren" })).toHaveCount(0);

  await leggTilRolle.click();
  await page.getByRole("menuitem", { name: "Arbeidsgiver", exact: true }).click();
  await rad.getByRole("button", { name: /Mentor\/Fadder/ }).click();
  await expect(virksomhet).toHaveValue("Eksempelbedrift");
  await rad.getByRole("button", { name: /Arbeidsgiver/ }).click();
  await expect(virksomhet).toHaveCount(0);
  await expect(leggTilRolle).toBeFocused();
});
