import { expect, type APIRequestContext, type Page } from "@playwright/test";

import { API_URL } from "./env";

/**
 * Synthetic data and setup shared by the browser tests. Each test creates its own
 * strategic context through the API, so tests never share state. The API is called
 * directly only to arrange or inspect data; what is under test happens in the browser.
 */

export type StrategicContext = {
  id: string;
  status: "draft" | "confirmed";
  version: number;
  details: Record<string, unknown> & { weekly_capacity_hours: number; primary_goal: string; team_size: number };
};

/** The LaunchPad AI demo company (synthetic). */
export const LAUNCHPAD = {
  company_name: "LaunchPad AI",
  product_description: "An onboarding assistant for B2B SaaS trials.",
  stage: "pre_seed",
  team_size: 2,
  primary_goal: "20 beta users",
  goal_baseline: "6 beta users",
  goal_why: "The pre-seed round needs proof that teams onboard without help.",
  main_blocker: "Trial users drop off before they finish setup.",
  goal_deadline: null,
  secondary_goals: ["Publish a public changelog"],
  weekly_capacity_hours: 15,
  constraints: ["No paid acquisition before the beta"],
} as const;

export async function createDraft(request: APIRequestContext): Promise<StrategicContext> {
  const response = await request.post(`${API_URL}/strategic-contexts`, { data: LAUNCHPAD });
  expect(response.status()).toBe(201);
  return (await response.json()) as StrategicContext;
}

export async function createConfirmedContext(request: APIRequestContext): Promise<StrategicContext> {
  const draft = await createDraft(request);
  const response = await request.post(`${API_URL}/strategic-contexts/${draft.id}/confirmation`, {
    data: { version: draft.version, confirmed: true },
  });
  expect(response.status()).toBe(200);
  return (await response.json()) as StrategicContext;
}

export async function getContext(request: APIRequestContext, id: string): Promise<StrategicContext> {
  const response = await request.get(`${API_URL}/strategic-contexts/${id}`);
  expect(response.status()).toBe(200);
  return (await response.json()) as StrategicContext;
}

/** Answer the setup cards one at a time, ending on the summary card. */
export async function fillIntake(page: Page, overrides: Partial<Record<string, string>> = {}) {
  const v = {
    company: "LaunchPad AI",
    building: "An onboarding assistant for B2B SaaS trials.",
    stage: "Pre-seed",
    team: "2",
    goal: "20 beta users",
    baseline: "6 beta users",
    why: "The pre-seed round needs proof that teams onboard without help.",
    blocker: "Trial users drop off before they finish setup.",
    capacity: "15",
    constraints: "No paid acquisition before the beta",
    ...overrides,
  };
  const next = () => page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByLabel("What is your company called?", { exact: true }).fill(v.company);
  await next();
  await page.getByLabel("What do you make, and who is it for?", { exact: true }).fill(v.building);
  await next();
  await page.getByRole("radio", { name: new RegExp(`^${v.stage}`) }).check();
  await next();
  await page.getByLabel("How many people work on it, you included?", { exact: true }).fill(v.team);
  await next();
  await page.getByLabel("What is the one result you need next?", { exact: true }).fill(v.goal);
  await next();
  await page.getByLabel("Where are you today on that?", { exact: true }).fill(v.baseline);
  await next();
  await expect(page.getByLabel(/^By when do you need it\?/)).toBeVisible();
  await next();
  await page.getByLabel("Why does it matter now?", { exact: true }).fill(v.why);
  await next();
  await page.getByLabel("What is the biggest thing in the way?", { exact: true }).fill(v.blocker);
  await next();
  await page.getByLabel("How many hours a week do you really have for it?", { exact: true }).fill(v.capacity);
  await next();
  await expect(page.getByLabel(/^Anything else you want to get done\?/)).toBeVisible();
  await next();
  await page.getByLabel(/^Is there anything you have decided not to do\?/).fill(v.constraints);
  await next();
  await expect(page.getByRole("heading", { name: "Check your answers." })).toBeVisible();
}

/**
 * The app's own alert. Next.js also renders an empty role="alert" route announcer, which
 * is not a form message.
 */
export function formAlert(page: Page) {
  return page.getByRole("alert").and(page.locator(":not(#__next-route-announcer__)"));
}

/** The value shown next to a label in a <dl> of results. */
export function resultValue(page: Page, label: string) {
  return page.locator("dt", { hasText: new RegExp(`^${label}$`) }).locator("xpath=following-sibling::dd[1]");
}

/** Width of the page's content vs. the viewport: equal when nothing overflows sideways. */
export async function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
}
