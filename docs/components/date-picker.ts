import type { ComponentPage } from "../page.ts";

export const datePickerPage: ComponentPage = {
  id: "date-picker",
  title: "DatePicker",
  description:
    "Field that shows the date and opens the calendar on the month of the current value. weekStartsOn chooses the first day of the week (0 = Sunday … 6 = Saturday). view: \"year\" opens a month picker instead of the day grid.",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `// import { signal } from "ignajs";
// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { DatePicker } from "ignaui";

const date = signal(null);

return div({ class: "flex flex-col gap-3 items-start" }, [
  DatePicker({
    value: date,
    onValueChange: (d) => date(d),
    placeholder: "Choose a date…",
  }),
  p({ class: "demo-desc" }, () => "Selected: " + (date() ? date().toDateString() : "none")),
]);`,
    },
    {
      id: "year-view",
      label: "Year view",
      code: `// import { signal } from "ignajs";
// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { DatePicker } from "ignaui";

const date = signal(null);
const range = signal(null);

return div({ class: "flex flex-col gap-3 items-start" }, [
  DatePicker({
    view: "year",
    value: date,
    onValueChange: (d) => date(d),
    onMonthRange: (r) => range(r),
    placeholder: "Pick a month…",
  }),
  p({ class: "demo-desc" }, () => "Selected: " + (date() ? date().toDateString() : "none")),
  p({ class: "demo-desc" }, () => {
    const r = range();
    return r ? "Range: " + r.from.toLocaleString() + " → " + r.to.toLocaleString() : "Range: none";
  }),
]);`,
    },
    {
      id: "week-start",
      label: "Week start",
      code: `// import { signal } from "ignajs";
// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { DatePicker } from "ignaui";

const date = signal(null);

return div({ class: "flex flex-col gap-3 items-start" }, [
  div({ class: "flex flex-wrap items-center gap-2" }, [
    DatePicker({
      value: date,
      onValueChange: (d) => date(d),
      placeholder: "Sunday first",
      weekStartsOn: 0,
    }),
    DatePicker({
      value: date,
      onValueChange: (d) => date(d),
      placeholder: "Monday first",
    }),
  ]),
  p({ class: "demo-desc" }, () => "Selected: " + (date() ? date().toDateString() : "none")),
]);`,
    },
    {
      id: "sizes",
      label: "Sizes",
      code: `// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { DatePicker } from "ignaui";

return div({ class: "flex flex-wrap items-center gap-2" }, [
  DatePicker({ size: "sm", placeholder: "Small" }),
  DatePicker({ placeholder: "Default" }),
  DatePicker({ size: "lg", placeholder: "Large" }),
]);`,
    },
    {
      id: "custom-trigger",
      label: "Custom trigger",
      code: `// import { signal } from "ignajs";
// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { Button, DatePicker } from "ignaui";

const date = signal(null);

return DatePicker({
  value: date,
  onValueChange: (d) => date(d),
  trigger: ({ label, isPlaceholder }) =>
    Button(
      { variant: "outline" },
      () => (isPlaceholder() ? "Pick a date" : label()),
    ),
});`,
    },
    {
      id: "time",
      label: "With hours (time)",
      code: `// import { signal } from "ignajs";
// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { DatePicker } from "ignaui";

const date = signal(null);

return div({ class: "flex flex-col gap-3 items-start" }, [
  DatePicker({ value: date, onValueChange: (d) => date(d), time: true, placeholder: "Choose a date & hour…" }),
  p({ class: "demo-desc" }, () => "Selected: " + (date() ? date().toLocaleString() : "none")),
]);`,
    },
    {
      id: "in-winbox",
      label: "Inside Winbox",
      code: `// import { signal } from "ignajs";
// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { Button, DatePicker, Winbox } from "ignaui";

const open = signal(false);
const date = signal(null);

return div([
  Button({ onclick: () => open(true) }, "Open Winbox"),
  Winbox({
    open,
    onOpenChange: (v) => open(v),
    title: "Pick a date",
    defaultPosition: { x: 40, y: 80 },
    defaultSize: { width: 380, height: 280 },
  },
    DatePicker({
      value: date,
      onValueChange: (d) => date(d),
      placeholder: "Choose a date…",
    }),
    p({ class: "demo-desc" }, () => "Selected: " + (date() ? date().toDateString() : "none")),
  ),
]);`,
    },
    {
      id: "in-dialog",
      label: "Inside Dialog",
      code: `// import { signal } from "ignajs";
// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { Button, DatePicker, Dialog } from "ignaui";

const open = signal(false);
const date = signal(null);

return div([
  Button({ onclick: () => open(true) }, "Open Dialog"),
  Dialog(
    {
      open,
      onOpenChange: (v) => open(v),
      title: "Pick a date",
      footer: Button({ variant: "outline", onclick: () => open(false) }, "Close"),
    },
    div({ class: "flex flex-col gap-3 items-start" }, [
      DatePicker({
        value: date,
        onValueChange: (d) => date(d),
        placeholder: "Choose a date…",
      }),
      p({ class: "demo-desc" }, () => "Selected: " + (date() ? date().toDateString() : "none")),
    ]),
  ),
]);`,
    },
  ],
  props: [
    { name: "value", type: "Date | null | (() => …)", description: "Controlled date (reactive getter) or initial date." },
    { name: "weekStartsOn", type: "0..6 | (() => …)", default: "1", description: "First day of the week; 0 = Sunday, 1 = Monday." },
    { name: "view", type: '"month" | "year"', default: '"month"', description: "Month view (day grid) or year view (12 month buttons). In year view picking a month selects the 1st of that month at 00:00 and closes the panel." },
    { name: "onMonthRange", type: "(range: DateRange) => void", description: "Year view only: receives the picked month as a half-open range, from the 1st of the month at 00:00 to the 1st of the next month at 00:00." },
    { name: "placeholder", type: "string", description: "Text when there is no date." },
    { name: "locale", type: "string", description: "Locale used to format the date and calendar." },
    { name: "size", type: '"sm" | "default" | "lg"', description: "Trigger and calendar scale." },
    { name: "time", type: "boolean", description: "Show an hour slider below the calendar (0–23h, step 1h); picked dates carry the hour and the trigger shows it." },
    { name: "trigger", type: "Element | ((state) => Element)", description: "Custom trigger element, or a builder receiving { open, label, isPlaceholder, value }. Default: a button with the calendar icon and formatted date. When passed, the default trigger props (class, style, size, rest) are ignored." },
    { name: "open", type: "boolean | (() => boolean)", description: "Controlled open state; pair with onOpenChange (e.g. to close from a custom trigger or another field)." },
    { name: "class", type: "string | (() => string)", description: "Extra classes on the default trigger, merged with ig-datepicker-trigger." },
    { name: "style / …rest", type: "unknown", description: "Other props (style, disabled, id, aria-*, data-*) are forwarded to the default trigger button." },
  ],
  events: [
    { name: "onValueChange", type: "(date: Date) => void", description: "Called when a date is chosen. In year view it receives the 1st of the picked month at 00:00." },
    { name: "onMonthRange", type: "(range: DateRange) => void", description: "Year view only: receives the picked month as a range from the 1st at 00:00 to the 1st of the next month at 00:00." },
    { name: "onOpenChange", type: "(open: boolean) => void", description: "Called when the popup opens or closes." },
  ],
};
