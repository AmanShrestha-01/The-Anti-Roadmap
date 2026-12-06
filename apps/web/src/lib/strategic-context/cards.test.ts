import assert from "node:assert/strict";
import { test } from "node:test";

import { CARD_BY_NAME, cardProblem, firstStepWithError, SETUP_CARDS, SETUP_STEPS, stepProblem, SUMMARY_STEP } from "./cards.ts";
import { EMPTY_FORM_VALUES, FIELD_NAMES } from "./types.ts";

test("every field has exactly one card", () => {
  assert.deepEqual([...SETUP_CARDS.map((c) => c.name)].sort(), [...FIELD_NAMES].sort());
});

test("six steps ask every field once, except other goals, which only the draft editor asks", () => {
  const asked = SETUP_STEPS.flatMap((s) => s.cards.map((c) => c.name));
  assert.equal(SETUP_STEPS.length, 6);
  assert.equal(new Set(asked).size, asked.length);
  assert.deepEqual([...asked].sort(), FIELD_NAMES.filter((n) => n !== "secondary_goals").sort());
  assert.equal(SUMMARY_STEP, 6);
});

test("a required card needs an answer; an optional one can be skipped", () => {
  assert.match(cardProblem(CARD_BY_NAME.company_name, "  ") ?? "", /Answer this/);
  assert.equal(cardProblem(CARD_BY_NAME.company_name, "Acme"), null);
  assert.equal(cardProblem(CARD_BY_NAME.goal_deadline, ""), null);
  assert.match(cardProblem(CARD_BY_NAME.stage, "") ?? "", /Pick one/);
});

test("a step names its first blank required answer", () => {
  const number = SETUP_STEPS[1];
  assert.equal(stepProblem(number, EMPTY_FORM_VALUES)?.name, "primary_goal");
  assert.equal(stepProblem(number, { ...EMPTY_FORM_VALUES, primary_goal: "20 users" })?.name, "goal_baseline");
  assert.equal(stepProblem(number, { ...EMPTY_FORM_VALUES, primary_goal: "20 users", goal_baseline: "6" }), null);
});

test("a failed submission opens the first step with an API error, at that field", () => {
  assert.equal(firstStepWithError({}), null);
  assert.deepEqual(firstStepWithError({ weekly_capacity_hours: "x", team_size: "y" }), { step: 0, name: "team_size" });
  assert.deepEqual(firstStepWithError({ week_deadlines: "x" }), { step: 4, name: "week_deadlines" });
  assert.deepEqual(firstStepWithError({ putting_off: "x" }), { step: 5, name: "putting_off" });
});

test("booked time and deadlines may be left empty; what is put off may not", () => {
  assert.equal(cardProblem(CARD_BY_NAME.booked, ""), null);
  assert.equal(cardProblem(CARD_BY_NAME.week_deadlines, ""), null);
  assert.match(cardProblem(CARD_BY_NAME.putting_off, "") ?? "", /Answer this/);
});
