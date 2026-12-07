# Hackathon submission

**Event:** HETIC AI Agents for Founders Challenge 2026.

## Pitch

First-time founders stall because too many plausible tasks compete for too few hours,
and nobody tells them what to let go. The Anti-Roadmap is an AI team that sorts a
founder's week into This week, Later and Drop, and checks each new idea before they say
yes. Four agents read the tasks, link them to the goal, argue for doing less and check
the answer. Plain code does every sum, the founder's own priorities outrank the hours,
and nothing is final until the founder says so.

## How it meets the challenge rules

| Rule | Where it is met |
| --- | --- |
| Agents for founders | Four LangGraph agents (Ravenclaw, Slytherin, Gryffindor, Hufflepuff) with their own rule files; see the README |
| Free models or free tiers | Runs on Gemini's free tier (`gemini-3.5-flash-lite`), chosen automatically when only a Gemini key is set; see [RESPONSIBLE_AI.md](RESPONSIBLE_AI.md#free-models) |
| At least one human checkpoint | Five: confirmed setup, confirmed hour guesses, accepting the week, must-do pins, the final decision on an idea |
| Responsible AI section | [RESPONSIBLE_AI.md](RESPONSIBLE_AI.md): data, privacy, limitations and failure cases |
| Declared use of AI | [RESPONSIBLE_AI.md](RESPONSIBLE_AI.md#use-of-ai-in-building-this-project) |
| Critical thinking by design | Gryffindor argues for doing less; Hufflepuff audits every agent; code rejects invented figures, impossible schedules and moved pins; challenges need evidence, not pressure |

## Demo script (about three minutes)

1. **Setup (40 s).** Four connected steps for a sample company, Pawtrail: pre-seed, from
   6 to 20 paying walkers, 15 focused hours this week, a part-time job on Thursday and
   Friday, a demo on Friday, and "calling walkers who left" as the thing being put off.
2. **Pour it in (40 s).** Add the week: "Call walkers who left" (4 h), "Learn agent
   code" (5 h), "Julie's task" (3 h) with the note "Her launch is Friday and I promised
   to help" and a must-do pin, "Gym" (2 h), "Go" (1 h) and "Redesign the logo" (4 h).
   The box overflows and turns red: 19 h of work for a 15 h week.
3. **Sort (60 s).** The four agents run. Julie's task stays in This week, because code
   keeps pins. What to point out in the agents' answer (model output, so it varies from
   run to run): how each task was read (the gym as the founder's own life, Julie's task
   as a promise), whether the biggest task was kept for its effect rather than its size,
   and Ravenclaw's question about "Go". Answer it and sort again.
4. **Decide (40 s).** Move one task by hand; the totals follow, from code. Accept the
   week. Then check a new idea ("Rebuild the backend") and show the verdict, the case
   against it and what would change the answer.

## Evidence for judges

- [README](../README.md): what it does, the agents and how to run it.
- [RESPONSIBLE_AI.md](RESPONSIBLE_AI.md): checkpoints, privacy, limits.
- [ARCHITECTURE.md](ARCHITECTURE.md): layers, data flow and security posture.
- [DECISIONS.md](DECISIONS.md): every significant trade-off, ADR-001 to ADR-035.
- [TESTING.md](TESTING.md): over 500 API tests and the browser suite, all on a fake
  model, run in GitHub Actions.
