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

/** Fill the intake form (the same fields appear in the draft editor). */
export async function fillIntake(page: Page, overrides: Partial<Record<string, string>> = {}) {
  const v = {
    company: "LaunchPad AI",
    building: "An onboarding assistant for B2B SaaS trials.",
    stage: "Pre-seed",
    team: "2",
    goal: "20 beta users",
    capacity: "15",
    constraints: "No paid acquisition before the beta",
    ...overrides,
  };
  await page.getByLabel("Company name", { exact: true }).fill(v.company);
  await page.getByLabel("What are you building?", { exact: true }).fill(v.building);
  await page.getByRole("radio", { name: new RegExp(`^${v.stage}`) }).check();
  await page.getByLabel("How many people work on it, including you?", { exact: true }).fill(v.team);
  await page.getByLabel("What is the one thing you most need to achieve next?", { exact: true }).fill(v.goal);
  await page.getByLabel("How many hours a week can you really give it?", { exact: true }).fill(v.capacity);
  // Optional fields' labels end with "Optional".
  await page.getByLabel(/^Any rules or limits you have set\?/).fill(v.constraints);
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
