import assert from "node:assert/strict";
import { test } from "node:test";

import { cardProblem, firstCardWithError, SETUP_CARDS, SUMMARY_STEP } from "./cards.ts";
import { FIELD_NAMES } from "./types.ts";

test("every field has exactly one card, and the summary comes last", () => {
  assert.deepEqual([...SETUP_CARDS.map((c) => c.name)].sort(), [...FIELD_NAMES].sort());
  assert.equal(SUMMARY_STEP, FIELD_NAMES.length);
});

test("a required card needs an answer; an optional one can be skipped", () => {
  const name = SETUP_CARDS.find((c) => c.name === "company_name")!;
  const deadline = SETUP_CARDS.find((c) => c.name === "goal_deadline")!;
  const stage = SETUP_CARDS.find((c) => c.name === "stage")!;
  assert.match(cardProblem(name, "  ") ?? "", /Answer this/);
  assert.equal(cardProblem(name, "Acme"), null);
  assert.equal(cardProblem(deadline, ""), null);
  assert.match(cardProblem(stage, "") ?? "", /Pick one/);
});

test("a failed submission opens the first card with an API error", () => {
  assert.equal(firstCardWithError({}), null);
  assert.equal(firstCardWithError({ weekly_capacity_hours: "x", team_size: "y" }), SETUP_CARDS.findIndex((c) => c.name === "team_size"));
});
