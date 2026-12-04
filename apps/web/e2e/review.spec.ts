import { expect, test } from "@playwright/test";

import { createConfirmedContext, createDraft } from "./support";

/**
 * The guided AI review. The suite's API has no model key (playwright.config.ts), so no
 * model is ever called: these tests cover the two steps, the live week bar (the free
 * capacity check, no AI), the "not configured" state and validation. Rendering a
 * successful review is covered by unit tests of the response shape.
 */

test("a confirmed context links to the AI review", async ({ page, request }) => {
  const context = await createConfirmedContext(request);
  await page.goto(`/intake/${context.id}`);
  await page.getByRole("link", { name: /^Check a new idea/ }).click();

  await expect(page).toHaveURL(`/review/${context.id}`);
  await expect(page.getByRole("heading", { level: 1, name: "Is this new idea worth your time right now?" })).toBeVisible();
  await expect(page.getByText("20 beta users")).toBeVisible();
  await expect(page.getByText("Live AI").first()).toBeVisible();
  await expect(page.getByText("Demo · scripted")).toHaveCount(0);
});

test("the week bar fills as tasks are added, then shows the idea's effect", async ({ page, request }) => {
  const context = await createConfirmedContext(request);
  await page.goto(`/review/${context.id}`);

  await page.getByRole("button", { name: "Talking to customers" }).click();
  await page.getByLabel("Hours", { exact: true }).first().fill("5");
  await page.getByRole("button", { name: "More hours for task 1" }).click();
  await expect(page.getByLabel("Hours", { exact: true }).first()).toHaveValue("6");
  await expect(page.getByText("6 h planned of 15 h, so 9 h free.")).toBeVisible();

  await page.getByRole("button", { name: /Next: your idea/ }).click();
  await expect(page.getByRole("heading", { name: "What new thing are you thinking of taking on?" })).toBeFocused();
  await page.getByRole("button", { name: "Rebuild the backend" }).click();
  await expect(page.getByLabel("What is the idea, in a few words?")).toHaveValue("Backend migration");
  await expect(page.getByText("With this idea: 16 h planned of 15 h, 1 h over.")).toBeVisible();

  await page.getByRole("button", { name: "4 h", exact: true }).click();
  await expect(page.getByText("With this idea: 10 h planned of 15 h, 5 h to spare.")).toBeVisible();
});

test("without a model key the review button explains why it is off", async ({ page, request }) => {
  const context = await createConfirmedContext(request);
  await page.goto(`/review/${context.id}`);
  await page.getByRole("button", { name: /Next: your idea/ }).click();
  await page.getByRole("button", { name: "Add a pricing page" }).click();

  await expect(page.getByRole("note")).toContainText("AI reviews are switched off on this server");
  await expect(page.getByRole("button", { name: /Get my second opinion/ })).toBeDisabled();
});

test("tasks can be added and removed", async ({ page, request }) => {
  const context = await createConfirmedContext(request);
  await page.goto(`/review/${context.id}`);

  await page.getByRole("button", { name: "Add another task" }).click();
  await expect(page.getByLabel("Task 2", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Remove task 2" }).click();
  await expect(page.getByLabel("Task 2", { exact: true })).toHaveCount(0);
});

test("a draft context must be confirmed first", async ({ page, request }) => {
  const draft = await createDraft(request);
  await page.goto(`/review/${draft.id}`);

  await expect(page.getByRole("heading", { level: 1, name: "Confirm your context first." })).toBeVisible();
  await expect(page.getByRole("button", { name: /Next: your idea/ })).toHaveCount(0);
});
