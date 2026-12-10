import type { Page } from "@playwright/test";
import { test, expect } from "../fixtures";
import { createAccount } from "../helpers/factories";
import { chooseIconSelectOption } from "../helpers/select";

// The Quick Add tour has the reader open Quick Add with its real header button,
// type a line, and close the dialog themselves before the closing card. These runs press those real
// controls, so a card parked over one, or an anchor that never mounts, fails
// here rather than in front of a user.

const TITLE = "Quick Add";
const WELCOME = "Record a transaction in one line";

async function startTour(page: Page) {
  await page.goto("/settings/tours");
  const row = page.getByRole("listitem").filter({
    has: page.getByText(TITLE, { exact: true }),
  });
  await row.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: WELCOME })).toBeVisible();
}

async function expectStep(page: Page, title: string) {
  await expect(
    page.getByRole("heading", { name: title, exact: true }),
  ).toBeVisible();
}

async function nextTo(page: Page, title: string) {
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expectStep(page, title);
}

/** From the open dialog to the end: type, read the chips, close it, then the closing card. */
async function tryItAndFinish(
  page: Page,
  {
    accountId,
    pickAccountOn,
    close,
  }: {
    accountId: string;
    pickAccountOn: "chips" | "save";
    close: "save" | "cancel";
  },
) {
  await expectStep(page, "Type a line");
  const dialog = page.getByRole("dialog", { name: "Quick Add" });
  await dialog.getByLabel("Entry").fill("12.50 coffee yesterday");
  await expectStep(page, "Check what Quick Add read");
  const chips = dialog.getByRole("group", { name: "Read As" });
  await expect(chips).toBeVisible();

  // A fresh user has no account history, so the account chip reads Missing
  // and Save stays disabled until it is picked. Both steps let the reader
  // reach the chip, and its list, which opens outside the spotlight.
  const pickAccount = async () => {
    await chips.getByRole("button", { name: /^Account:/ }).click();
    await chooseIconSelectOption(
      dialog.getByRole("combobox", { name: "Account" }),
      { value: accountId },
    );
  };
  if (pickAccountOn === "chips") await pickAccount();
  await nextTo(page, "Save it, or finish it in the full form");
  // Full Form is disabled while the tour walks the dialog.
  await expect(
    dialog.getByRole("button", { name: "Full Form", exact: true }),
  ).toBeDisabled();
  if (pickAccountOn === "save") await pickAccount();
  await dialog
    .getByRole("button", {
      name: close === "save" ? "Save" : "Cancel",
      exact: true,
    })
    .click();
  await expect(dialog).toBeHidden();

  await expectStep(page, "Quick Add from anywhere");
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Quick Add from anywhere" }),
  ).toBeHidden();

  // A full navigation reloads persisted progress rather than trusting the store.
  await page.goto("/settings/tours");
  const row = page.getByRole("listitem").filter({
    has: page.getByText(TITLE, { exact: true }),
  });
  await expect(
    row.getByRole("button", { name: "Retake", exact: true }),
  ).toBeVisible();
}

test.describe("Quick Add tour", () => {
  test("opens Quick Add from the header and saves the line", async ({
    authedPage: page,
    api,
  }) => {
    const account = await createAccount(api, { name: "Tour Chequing" });
    await page.setViewportSize({ width: 1440, height: 900 });
    await startTour(page);
    await nextTo(page, "Open Quick Add");
    await expect(page).toHaveURL(/\/transactions/);

    await page
      .getByRole("main")
      .getByRole("button", { name: "Quick Add", exact: true })
      .click();
    await tryItAndFinish(page, {
      accountId: account.id,
      pickAccountOn: "save",
      close: "save",
    });

    // The line the reader typed was saved as a transaction.
    await page.goto("/transactions");
    await expect(
      page.getByRole("main").getByText("coffee").first(),
    ).toBeVisible();
  });

  test("in a narrow window, opens Quick Add from the same header button", async ({
    authedPage: page,
    api,
  }) => {
    const account = await createAccount(api, { name: "Tour Chequing" });
    await page.setViewportSize({ width: 1024, height: 768 });
    await startTour(page);
    await nextTo(page, "Open Quick Add");
    await expect(page).toHaveURL(/\/transactions/);

    await page
      .getByRole("main")
      .getByRole("button", { name: "Quick Add", exact: true })
      .click();
    await expect(page.getByRole("dialog", { name: "Quick Add" })).toBeVisible();
    await tryItAndFinish(page, {
      accountId: account.id,
      pickAccountOn: "chips",
      close: "cancel",
    });
  });
});
