import { expect, test } from "@playwright/test";

/**
 * The home page. The suite's API has no model key (playwright.config.ts), so the hero
 * says the AI review is off rather than naming a model. The Monday example is fixed copy.
 */

test("the Monday example pours in, sorts, and the main button starts setup", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Every great company said no to almost everything." })).toBeVisible();
  await expect(page.getByText("The AI review is switched off on this server right now.")).toBeVisible();
  await expect(page.getByText("Example · sample week")).toBeVisible();

  await page.getByRole("button", { name: "Pour in a Monday" }).click();
  await expect(page.getByText(/24 hours of work in a 15-hour week, 9 hours over/)).toBeVisible();
  await page.getByRole("button", { name: "Sort it into a week that fits" }).click();
  await expect(page.getByText(/three tasks fit this week, 12 of 15 hours/)).toBeVisible();
  await expect(page.getByText("Nobody signs up because of a logo at this stage.")).toBeVisible();
  await page.getByRole("button", { name: "Start again" }).click();
  await expect(page.getByRole("button", { name: "Pour in a Monday" })).toBeVisible();

  await page.getByRole("link", { name: /Get started, it takes 2 minutes/ }).click();
  await expect(page).toHaveURL("/intake");
});
