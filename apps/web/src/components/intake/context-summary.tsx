import type { ReactNode } from "react";

import { STAGE_LABELS, type StrategicContextDetails } from "@/lib/strategic-context/types";

const UTC_DATE_TIME = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});
const UTC_DATE = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });

/** Timestamps are shown in UTC so the server and browser render the same text. */
export function formatUtc(iso: string): string {
  return `${UTC_DATE_TIME.format(new Date(iso))} UTC`;
}

function List({ items }: { items: string[] }) {
  if (items.length === 0) return <span className="text-muted">None</span>;
  return (
    <ul className="list-disc space-y-1 pl-5">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

/** Read-only view of exactly what the API stored. Text is rendered as text, never HTML. */
export function ContextSummary({ details }: { details: StrategicContextDetails }) {
  const rows: { label: string; value: ReactNode }[] = [
    { label: "Company", value: details.company_name },
    { label: "Building", value: details.product_description },
    { label: "Stage", value: STAGE_LABELS[details.stage] },
    { label: "Team size", value: details.team_size },
    { label: "Current goal", value: details.primary_goal },
    {
      label: "Target date",
      value: details.goal_deadline ? (
        UTC_DATE.format(new Date(`${details.goal_deadline}T00:00:00Z`))
      ) : (
        <span className="text-muted">Not set</span>
      ),
    },
    { label: "Other goals", value: <List items={details.secondary_goals} /> },
    { label: "Weekly capacity", value: `${details.weekly_capacity_hours} h` },
    { label: "Constraints", value: <List items={details.constraints} /> },
  ];

  return (
    <dl className="divide-y divide-line text-sm">
      {rows.map((row) => (
        <div key={row.label} className="grid gap-1 py-3 sm:grid-cols-[9rem_1fr] sm:gap-4">
          <dt className="text-muted">{row.label}</dt>
          <dd className="break-words text-ink">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
