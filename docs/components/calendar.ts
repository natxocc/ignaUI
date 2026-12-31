import type { ComponentPage } from "../page.ts";

export const calendarPage: ComponentPage = {
  id: "calendar",
  title: "Calendar",
  description:
    "Monthly grid of days with single selection, or a year view with 12 month buttons.",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `// import { signal } from "ignajs";
// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { Calendar } from "ignaui";

const date = signal(new Date());

return div({ class: "flex flex-col gap-3" }, [
  Calendar({ value: date, onValueChange: (d) => date(d) }),
  p({ class: "demo-desc" }, () => "Selected: " + (date()?.toDateString() ?? "none")),
]);`,
    },
    {
      id: "sizes",
      label: "Sizes",
      code: `// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { Calendar } from "ignaui";

return div({ class: "flex flex-wrap gap-6 items-start" }, [
  div({ class: "flex flex-col gap-2" }, [
    p({ class: "demo-desc" }, "Small"),
    Calendar({ size: "sm" }),
  ]),
  div({ class: "flex flex-col gap-2" }, [
    p({ class: "demo-desc" }, "Default"),
    Calendar(),
  ]),
  div({ class: "flex flex-col gap-2" }, [
    p({ class: "demo-desc" }, "Large"),
    Calendar({ size: "lg" }),
  ]),
]);`,
    },
    {
      id: "week-start",
      label: "Week start",
      code: `// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { Calendar } from "ignaui";

const sample = (label, weekStartsOn) =>
  div({ class: "flex flex-col gap-2" }, [
    p({ class: "demo-desc" }, label),
    Calendar({ weekStartsOn }),
  ]);

return div({ class: "flex flex-wrap gap-6" }, [
  sample("Monday first", 1),
  sample("Sunday first", 0),
  sample("Saturday first", 6),
]);`,
    },
    {
      id: "year",
      label: "Year view",
      code: `// import { signal } from "ignajs";
// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { Calendar } from "ignaui";

const picked = signal(null);
const range = signal(null);

const readout = () => {
  const ym = picked();
  const r = range();
  if (!ym || !r) return "Pick a month";
  return ym.year + "-" + String(ym.month + 1).padStart(2, "0") +
    " · range " + r.from.toLocaleString() + " → " + r.to.toLocaleString();
};

return div({ class: "flex flex-col gap-3" }, [
  Calendar({
    view: "year",
    onValueChange: (ym) => picked(ym),
    onMonthRange: (r) => range(r),
  }),
  p({ class: "demo-desc" }, readout),
]);`,
    },
    {
      id: "range",
      label: "Range",
      code: `// import { signal } from "ignajs";
// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { CalendarRange } from "ignaui";

const range = signal(null);

const readout = () => {
  const r = range();
  if (!r || !r.from) return "Pick a range";
  return r.from.toDateString() + " → " + (r.to ? r.to.toDateString() : "…");
};

return div({ class: "flex flex-col gap-3" }, [
  CalendarRange({
    value: range,
    onValueChange: (next) => range(next),
  }),
  p({ class: "demo-desc" }, readout),
]);`,
    },
    {
      id: "bounds",
      label: "Date bounds",
      code: `// import { Calendar } from "ignaui";

const today = new Date();
const max = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7);

return Calendar({ min: today, max });`,
    },
    {
      id: "time",
      label: "With hours (time)",
      code: `// import { signal } from "ignajs";
// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { Calendar, CalendarRange } from "ignaui";

const date = signal(null);
const range = signal(null);

const fmt = (d) => (d ? d.toLocaleString() : "none");

return div({ class: "flex flex-wrap gap-6 items-start" }, [
  div({ class: "flex flex-col gap-2" }, [
    p({ class: "demo-desc" }, "Calendar + hour slider"),
    Calendar({ value: date, onValueChange: (d) => date(d), time: true }),
    p({ class: "demo-desc" }, () => "Selected: " + fmt(date())),
  ]),
  div({ class: "flex flex-col gap-2" }, [
    p({ class: "demo-desc" }, "Range + two sliders"),
    CalendarRange({ value: range, onValueChange: (r) => range(r), time: true }),
    p({ class: "demo-desc" }, () => {
      const r = range();
      return r && r.from ? fmt(r.from) + " → " + (r.to ? fmt(r.to) : "…") : "none";
    }),
  ]),
]);`,
    },
  ],
  usage: "Calendar({ PROPS, EVENTS }) · CalendarRange({ PROPS, EVENTS })",
  props: [
    { name: "value", type: "Date | null | (() => …)", description: "Controlled or initial date (CalendarRange uses DateRange | null). In year view it seeds the displayed year and highlights the selected month." },
    { name: "view", type: '"month" | "year"', default: '"month"', description: "Month view (day grid) or year view (12 month buttons and year-only arrows). Year view is available on Calendar only." },
    { name: "defaultMonth", type: "Date", description: "Month (or year in year view) shown initially (defaults to the value's month/year, or today)." },
    { name: "open", type: "boolean | (() => …)", description: "When it becomes true, snaps the displayed month back to the current value." },
    { name: "weekStartsOn", type: "0..6 | (() => …)", default: "1", description: "First day of the week; 0 = Sunday, 1 = Monday." },
    { name: "locale", type: "string", description: "Locale used for month/weekday labels." },
    { name: "min / max", type: "Date", description: "Selectable date bounds (day granularity)." },
    { name: "time", type: "boolean", description: "Show an hour slider below the grid (0–23h, step 1h); picked dates carry the hour. CalendarRange shows one slider per endpoint." },
    { name: "size", type: '"sm" | "default" | "lg"', default: '"default"', description: "Grid scale (compact, default or roomy)." },
    { name: "CalendarRange", type: "CalendarRangeProps", description: "Range variant: value is DateRange | null and onValueChange receives DateRange." },
  ],
  events: [
    { name: "onValueChange", type: "(value: Date | YearMonth) => void", description: "Month view receives the chosen Date; year view receives { year, month } (month 0–11). CalendarRange receives a DateRange." },
    { name: "onMonthRange", type: "(range: DateRange) => void", description: "Year view only: receives the picked month as a half-open range, from the 1st of the month at 00:00 to the 1st of the next month at 00:00." },
  ],
};
