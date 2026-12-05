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
  customer_problem: "Small B2B teams; today they onboard trial users by hand.",
  evidence: "Three pilot teams asked to keep using it after the trial.",
  runway: "About nine months of savings.",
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

/** Answer the six setup steps, ending on the summary. */
export async function fillIntake(page: Page, overrides: Partial<Record<string, string>> = {}) {
  const v = {
    company: "LaunchPad AI",
    building: "An onboarding assistant for B2B SaaS trials.",
    stage: "Pre-seed",
    team: "2",
    customer: "Small B2B teams; today they onboard trial users by hand.",
    evidence: "Three pilot teams asked to keep using it after the trial.",
    goal: "20 beta users",
    baseline: "6 beta users",
    runway: "About nine months of savings.",
    capacity: "15",
    blocker: "Trial users drop off before they finish setup.",
    constraints: "No paid acquisition before the beta",
    ...overrides,
  };
  const label = (text: string) => page.getByLabel(text, { exact: true });
  const next = () => page.getByRole("button", { name: /^(Next|Review)$/ }).click();
  // 1. Your company
  await label("What is your company called?").fill(v.company);
  await label("What do you make, and who is it for?").fill(v.building);
  await page.getByRole("radio", { name: new RegExp(`^${v.stage}`) }).check();
  await label("How many people work on it, you included?").fill(v.team);
  await next();
  // 2. Your customer, 3. Your proof
  await label("Who has the problem, and how do they handle it today?").fill(v.customer);
  await next();
  await label("What have people actually done to show they want it?").fill(v.evidence);
  await next();
  // 4. Your number
  await label("What is the one result you need next?").fill(v.goal);
  await label("Where are you today on that?").fill(v.baseline);
  await next();
  // 5. Your fuel
  await label("How long can you keep going as you are?").fill(v.runway);
  await label("How many hours a week do you really have for it?").fill(v.capacity);
  await next();
  // 6. Your risk
  await label("What is most likely to stop you?").fill(v.blocker);
  await page.getByLabel(/^What have you decided not to do yet\?/).fill(v.constraints);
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
