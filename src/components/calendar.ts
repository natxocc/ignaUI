import { effect, h, signal, untrack } from "ignajs";
import { readProp } from "../core/props.ts";
import { t } from "../lang/index.ts";
import type { Child, PropValue } from "ignajs";
import { cn, mergeClass } from "../core/cn.ts";
import { cva } from "../core/variants.ts";
import { addMonths, addYears, sameDay, startOfDay } from "../core/dates.ts";
import { useStateValue } from "../core/state.ts";
import { formatHour, formatWith } from "../lang/format.ts";
import { Slider } from "./slider.ts";
import { Icon } from "./icon.ts";

export interface DateRange {
  from: Date | null;
  to: Date | null;
}

/** Year and zero-based month (0 = January … 11 = December, like Date#getMonth). */
export interface YearMonth {
  year: number;
  month: number;
}

/** "month" is the day grid; "year" shows the 12 months of a year. */
export type CalendarView = "month" | "year";

/** 0 = Sunday … 6 = Saturday. */
export type WeekStart = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type CalendarSize = "sm" | "default" | "lg";

const calendarStyles = cva("ig-calendar", {
  variants: {
    size: {
      sm: "ig-calendar--sm",
      lg: "ig-calendar--lg",
    },
  },
});

interface CalendarBaseProps {
  /** Month shown initially (defaults to the value's month/year, or today). */
  defaultMonth?: Date;
  /** When this becomes true, snap the view back to the current value. */
  open?: PropValue<boolean>;
  /** First day of the week (0 = Sunday … 6 = Saturday). Default 1 (Monday). */
  weekStartsOn?: WeekStart | (() => WeekStart);
  locale?: string;
  min?: Date;
  max?: Date;
  /** Show an hour slider (0–23, step 1h) below the grid; picked dates carry the hour. Ignored in year view. */
  time?: boolean;
  /** Grid scale: compact, default or roomy. */
  size?: PropValue<CalendarSize>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

export interface CalendarMonthProps extends CalendarBaseProps {
  /** "month" (default): day grid; clicking a day emits a Date. */
  view?: "month";
  value?: PropValue<Date | null>;
  onValueChange?: (date: Date) => void;
}

export interface CalendarYearProps extends CalendarBaseProps {
  /** "year": 12 month buttons with year-only arrows; clicking a month emits YearMonth. */
  view: "year";
  /** Seeds the displayed year and highlights the selected month. */
  value?: PropValue<Date | null>;
  onValueChange?: (value: YearMonth) => void;
  /** Called with the picked month as a half-open range: 1st 00:00 → 1st of next month 00:00. */
  onMonthRange?: (range: DateRange) => void;
}

export type CalendarProps = CalendarMonthProps | CalendarYearProps;

export interface CalendarRangeProps {
  value?: PropValue<DateRange | null>;
  onValueChange?: (range: DateRange) => void;
  /** Month shown initially (defaults to the value's month, or today). */
  defaultMonth?: Date;
  /** When this becomes true, snap the month view back to the current value. */
  open?: PropValue<boolean>;
  /** First day of the week (0 = Sunday … 6 = Saturday). Default 1 (Monday). */
  weekStartsOn?: WeekStart | (() => WeekStart);
  locale?: string;
  min?: Date;
  max?: Date;
  /** Show hour sliders (0–23, step 1h) below the grid — one for each endpoint. */
  time?: boolean;
  /** Grid scale: compact, default or roomy. */
  size?: PropValue<CalendarSize>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Copy of `d` with the hour set and minutes/seconds/ms zeroed. */
const withHour = (d: Date, hour: number): Date => {
  const copy = new Date(d);
  copy.setHours(hour, 0, 0, 0);
  return copy;
};

/**
 * Month-view signal seeded from `defaultMonth`, then the current value, then
 * today. When `open` is provided, every closed -> open transition snaps the
 * view back to the current value (or `defaultMonth`/today when empty) without
 * interfering with in-session navigation.
 */
function monthView(
  defaultMonth: Date | undefined,
  anchor: () => Date | null,
  open?: PropValue<boolean>,
): { read: () => Date; write: (next: Date) => void } {
  const firstOfMonth = (date: Date): Date =>
    new Date(date.getFullYear(), date.getMonth(), 1);
  const current = (): Date | null => untrack(anchor);
  const view = signal(firstOfMonth(defaultMonth ?? current() ?? new Date()));

  if (open) {
    let wasOpen = false;
    effect(() => {
      const isOpen = readProp(open);
      if (isOpen && !wasOpen) {
        view(firstOfMonth(current() ?? defaultMonth ?? new Date()));
      }
      wasOpen = isOpen;
    });
  }

  return { read: view, write: (next) => view(firstOfMonth(next)) };
}

/** Value equality used to avoid overwriting an in-progress range. */
export const sameRange = (
  a: DateRange | null | undefined,
  b: DateRange | null | undefined,
): boolean => {
  if (a === b) return true;
  if (!a || !b) return false;
  return a.from?.getTime() === b.from?.getTime() && a.to?.getTime() === b.to?.getTime();
};

/**
 * Mirrors a controlled range into the local draft when the external value
 * really changes, ignoring unrelated re-renders and echo-free local drafts.
 */
export function mirrorControlledRange(
  value: () => DateRange | null,
  setSelected: (range: DateRange | null) => void,
): void {
  let lastExternal: DateRange | null | undefined;
  effect(() => {
    const next = value();
    if (!sameRange(next, lastExternal)) {
      lastExternal = next;
      setSelected(next);
    }
  });
}

/** Single or double chevron. */
const CHEVRONS = (dir: "left" | "right", double = false): Element =>
  Icon({
    name: double
      ? dir === "left"
        ? "chevrons-left"
        : "chevrons-right"
      : dir === "left"
        ? "chevron-left"
        : "chevron-right",
    size: 16,
  });

const weekdays = (locale: string | undefined, weekStartsOn: WeekStart): string[] => {
  const out: string[] = [];
  for (let i = 0; i < 7; i++) {
    const day = new Date(2024, 0, 7 + ((i + weekStartsOn) % 7));
    out.push(formatWith(day, { weekday: "short" }, locale));
  }
  return out;
};

interface DayCellState {
  /** Single-selection highlight. */
  selected?: boolean;
  /** Range endpoints. */
  rangeStart?: boolean;
  rangeEnd?: boolean;
  /** Days strictly between the endpoints (or the hover preview). */
  inRange?: boolean;
}

interface MonthGridOptions {
  view: Date;
  weekStartsOn: WeekStart;
  locale?: string;
  min?: Date;
  max?: Date;
  stateFor: (day: Date) => DayCellState;
  onPick: (day: Date) => void;
  onHover?: (day: Date | null) => void;
}

/** Shared 6-week month grid used by Calendar and CalendarRange. */
function monthGrid(options: MonthGridOptions): Element {
  const { view, weekStartsOn, locale, min, max, stateFor, onPick, onHover } = options;
  const first = new Date(view.getFullYear(), view.getMonth(), 1);
  const offset = (first.getDay() - weekStartsOn + 7) % 7;
  const daysInMonth = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  const cells: Element[] = [];

  for (let i = 0; i < 42; i++) {
    const dayNum = i - offset + 1;
    const date = new Date(view.getFullYear(), view.getMonth(), dayNum);
    const outside = dayNum < 1 || dayNum > daysInMonth;
    const day = startOfDay(date);
    const disabled =
      (min !== undefined && day < startOfDay(min)) ||
      (max !== undefined && day > startOfDay(max));

    // Attributes read the live state in their own reactive bindings, so
    // hovering/selecting only updates classes — the buttons are never replaced
    // between mousedown and click.
    const stateOf = (): DayCellState => stateFor(day);
    const isActive = (state: DayCellState): boolean =>
      !!(state.selected || state.rangeStart || state.rangeEnd);

    cells.push(
      h(
        "button",
        {
          type: "button",
          class: () => {
            const state = stateOf();
            return cn(
              "ig-calendar-day",
              outside && "is-outside",
              state.selected && "is-selected",
              state.rangeStart && "is-range-start",
              state.rangeEnd && "is-range-end",
              state.inRange && "is-in-range",
              sameDay(date, new Date()) && "is-today",
            );
          },
          disabled,
          "aria-selected": () => (isActive(stateOf()) ? "true" : undefined),
          "aria-label": formatWith(date, { dateStyle: "full" }, locale),
          tabindex: () => (isActive(stateOf()) ? "0" : "-1"),
          onmouseenter: () => onHover?.(day),
          onclick: () => onPick(day),
        },
        String(date.getDate()),
      ),
    );
  }

  return h("div", { class: "ig-calendar-grid", onmouseleave: () => onHover?.(null) }, cells);
}

interface CalendarNavOptions {
  getView: () => Date;
  setView: (view: Date) => void;
  locale?: string;
  /** Year view: « ‹ Year › » with single chevrons that step a full year. */
  yearOnly?: boolean;
}

const NAV_BTN = "ig-calendar-nav-btn";

/** Month header: « ‹ Month Year › » (outer chevrons step a full year). */
function calendarNav(options: CalendarNavOptions): Element {
  const { getView, setView, locale, yearOnly } = options;
  const monthName = (): string => {
    const month = formatWith(getView(), { month: "long" }, locale);
    return month.charAt(0).toUpperCase() + month.slice(1);
  };
  const yearLabel = (): string => String(getView().getFullYear());

  if (yearOnly) {
    return h("div", { class: "ig-calendar-nav" }, [
      h(
        "button",
        {
          type: "button",
          class: NAV_BTN,
          "aria-label": t("ig.previousYear"),
          onclick: () => setView(addYears(getView(), -1)),
        },
        CHEVRONS("left"),
      ),
      h("span", { class: "ig-calendar-year-title", "aria-live": "polite" }, yearLabel),
      h(
        "button",
        {
          type: "button",
          class: NAV_BTN,
          "aria-label": t("ig.nextYear"),
          onclick: () => setView(addYears(getView(), 1)),
        },
        CHEVRONS("right"),
      ),
    ]);
  }

  return h("div", { class: "ig-calendar-nav" }, [
    h("div", { class: "ig-calendar-nav-group" }, [
      h(
        "button",
        {
          type: "button",
          class: NAV_BTN,
          "aria-label": t("ig.previousYear"),
          onclick: () => setView(addYears(getView(), -1)),
        },
        CHEVRONS("left", true),
      ),
      h(
        "button",
        {
          type: "button",
          class: NAV_BTN,
          "aria-label": t("ig.previousMonth"),
          onclick: () => setView(addMonths(getView(), -1)),
        },
        CHEVRONS("left"),
      ),
    ]),
    h("div", { class: "ig-calendar-month", "aria-live": "polite" }, [
      h("span", { class: "ig-calendar-month-name" }, monthName),
      h("span", { class: "ig-calendar-year" }, yearLabel),
    ]),
    h("div", { class: "ig-calendar-nav-group" }, [
      h(
        "button",
        {
          type: "button",
          class: NAV_BTN,
          "aria-label": t("ig.nextMonth"),
          onclick: () => setView(addMonths(getView(), 1)),
        },
        CHEVRONS("right"),
      ),
      h(
        "button",
        {
          type: "button",
          class: NAV_BTN,
          "aria-label": t("ig.nextYear"),
          onclick: () => setView(addYears(getView(), 1)),
        },
        CHEVRONS("right", true),
      ),
    ]),
  ]);
}

interface YearGridOptions {
  year: number;
  selected: Date | null;
  locale?: string;
  min?: Date;
  max?: Date;
  onPick: (month: number) => void;
}

/** 12 month buttons (4 × 3) for the year view. */
function yearGrid(options: YearGridOptions): Element {
  const { year, selected, locale, min, max, onPick } = options;
  const today = new Date();
  const cells: Element[] = [];

  for (let month = 0; month < 12; month++) {
    const first = new Date(year, month, 1);
    const last = new Date(year, month + 1, 0);
    const disabled =
      (min !== undefined && last < startOfDay(min)) ||
      (max !== undefined && first > startOfDay(max));
    const active =
      !!selected && selected.getFullYear() === year && selected.getMonth() === month;
    const isCurrent = today.getFullYear() === year && today.getMonth() === month;

    cells.push(
      h(
        "button",
        {
          type: "button",
          class: cn(
            "ig-calendar-month-btn",
            active && "is-selected",
            isCurrent && "is-today",
          ),
          disabled,
          "aria-selected": active ? "true" : undefined,
          "aria-label": formatWith(first, { month: "long", year: "numeric" }, locale),
          onclick: () => onPick(month),
        },
        formatWith(first, { month: "short" }, locale),
      ),
    );
  }

  return h("div", { class: "ig-calendar-months" }, cells);
}

interface HourSliderOptions {
  /** Visible row label (reactive getter or string); omit for a bare slider. */
  label?: Child;
  value: () => number;
  onChange: (hour: number) => void;
  locale?: string;
}

/** One hour-of-day row: optional label + range input (0–23, step 1h) + readout. */
function hourSlider(options: HourSliderOptions): Element {
  const { label, value, onChange, locale } = options;
  return h("div", { class: "ig-calendar-time" }, [
    label ? h("span", { class: "ig-calendar-time-label" }, label) : null,
    Slider({
      value,
      onValueChange: onChange,
      min: 0,
      max: 23,
      step: 1,
      "aria-label": typeof label === "function" ? undefined : label,
    }),
    h("span", { class: "ig-calendar-time-value" }, () => formatHour(value(), locale)),
  ]);
}

/** Calendar — month grid with single-date selection, or a year view. */
export function Calendar(props: CalendarProps = {}): Element {
  const {
    value,
    onValueChange,
    defaultMonth,
    open,
    weekStartsOn = 1,
    locale,
    min,
    max,
    time,
    size,
    view: viewMode = "month",
    class: cls,
    ...rest
  } = props;
  const isYear = viewMode === "year";
  const change = onValueChange as ((value: Date | YearMonth) => void) | undefined;
  const monthRange = (props as CalendarYearProps).onMonthRange;

  // Month view emits Date; year view emits { year, month } (month 0-11).
  const emit = (v: Date | null): void => {
    if (!v || !change) return;
    if (isYear) change({ year: v.getFullYear(), month: v.getMonth() });
    else change(v);
  };
  const selected = useStateValue<Date | null>(value, null, change ? emit : undefined);
  const view = monthView(defaultMonth, () => selected.read(), open);

  // Hour of day for the picked date; follows external value changes too.
  // Untracked seed read: construction must not subscribe the caller's scope.
  const hour = signal(untrack(() => selected.read()?.getHours() ?? 0));
  if (time && !isYear) {
    effect(() => {
      const v = selected.read();
      if (v && v.getHours() !== hour()) hour(v.getHours());
    });
  }

  const weekStart = (): WeekStart =>
    readProp(weekStartsOn);

  const renderGrid = (): Element =>
    monthGrid({
      view: view.read(),
      weekStartsOn: weekStart(),
      locale,
      min,
      max,
      stateFor: (day) => ({ selected: sameDay(day, selected.read()) }),
      onPick: (day) =>
        selected.write(time ? withHour(startOfDay(day), hour()) : day),
    });

  const renderYear = (): Element =>
    yearGrid({
      year: view.read().getFullYear(),
      selected: selected.read(),
      locale,
      min,
      max,
      onPick: (month) => {
        const year = view.read().getFullYear();
        selected.write(new Date(year, month, 1));
        monthRange?.({
          from: new Date(year, month, 1, 0, 0, 0),
          to: new Date(year, month + 1, 1, 0, 0, 0),
        });
      },
    });

  const content: Element[] = [
    calendarNav({
      getView: view.read,
      setView: view.write,
      locale,
      yearOnly: isYear,
    }),
  ];
  if (isYear) {
    content.push(h("div", { class: "ig-calendar-body" }, () => renderYear()));
  } else {
    content.push(
      h(
        "div",
        { class: "ig-calendar-weekdays" },
        () =>
          weekdays(locale, weekStart()).map((d) =>
            h(
              "span",
              { class: "ig-calendar-weekday", "aria-hidden": "true" },
              d,
            ),
          ),
      ),
      h("div", { class: "ig-calendar-body" }, () => renderGrid()),
    );
    if (time) {
      content.push(
        hourSlider({
          label: t("ig.hour"),
          value: () => hour(),
          onChange: (h) => {
            hour(h);
            const current = selected.read();
            if (current) selected.write(withHour(current, h));
          },
          locale,
        }),
      );
    }
  }

  return h(
    "div",
    {
      ...rest,
      class: mergeClass(
        mergeClass(calendarStyles({ size }), isYear ? "ig-calendar--year" : undefined),
        cls,
      ),
    },
    content,
  );
}

/**
 * CalendarRange — month grid where a start and an end date can be picked.
 * The first click sets the start, the second one the end; a third click starts
 * a new range. Hovering previews the pending range.
 */
export function CalendarRange(props: CalendarRangeProps = {}): Element {
  const {
    value,
    onValueChange,
    defaultMonth,
    open,
    weekStartsOn = 1,
    locale,
    min,
    max,
    time,
    size,
    class: cls,
    ...rest
  } = props;

  const controlled = typeof value === "function";
  // Untrack the seeding read: initializing state must not subscribe the caller's
  // reactive scope, or building this component inside a binding that tracks the
  // value would recreate it (and close any open popup) on every change.
  const selected = signal<DateRange | null>(
    untrack(() => (controlled ? (value as () => DateRange | null)() : (value ?? null))),
  );
  const view = monthView(
    defaultMonth,
    () => {
      const current = selected();
      return current?.from ?? current?.to ?? null;
    },
    open,
  );
  const hovered = signal<Date | null>(null);

  // Hour of day per endpoint; follows external value changes too. Seed reads are
  // untracked: construction must not subscribe the caller's reactive scope.
  const fromHour = signal(untrack(() => selected()?.from?.getHours() ?? 0));
  const toHour = signal(untrack(() => selected()?.to?.getHours() ?? 0));
  if (time) {
    effect(() => {
      const from = selected()?.from;
      if (from && from.getHours() !== fromHour()) fromHour(from.getHours());
    });
    effect(() => {
      const to = selected()?.to;
      if (to && to.getHours() !== toHour()) toHour(to.getHours());
    });
  }

  if (controlled) {
    // Optimistic mirror: keep the in-progress selection visible even when the
    // parent has not echoed the new value back through `value` yet. Only reset
    // when the external range really changed (not on unrelated re-renders).
    mirrorControlledRange(
      () => (value as () => DateRange | null)(),
      (next) => selected(next),
    );
  }

  const write = (range: DateRange): void => {
    selected(range);
    onValueChange?.(range);
  };

  const weekStart = (): WeekStart =>
    readProp(weekStartsOn);

  // With `time`, each endpoint carries its slider's hour of day.
  const stamp = (d: Date, h: () => number): Date =>
    time ? withHour(d, h()) : d;

  const pick = (day: Date): void => {
    const current = selected() ?? { from: null, to: null };
    const from = current.from ? startOfDay(current.from) : null;
    const to = current.to ? startOfDay(current.to) : null;
    if (!from || to) {
      write({ from: stamp(day, fromHour), to: null });
    } else if (day < from) {
      write({ from: stamp(day, fromHour), to: stamp(from, toHour) });
    } else {
      write({ from: stamp(from, fromHour), to: stamp(day, toHour) });
    }
  };

  // Moving an endpoint slider rewrites that endpoint's hour (when it exists).
  const setEndpointHour = (which: "from" | "to", h: number): void => {
    if (which === "from") fromHour(h);
    else toHour(h);
    const current = selected();
    if (!current) return;
    const endpoint = current[which];
    if (!endpoint) return;
    write({ ...current, [which]: withHour(endpoint, h) });
  };

  const renderGrid = (): Element =>
    monthGrid({
      view: view.read(),
      weekStartsOn: weekStart(),
      locale,
      min,
      max,
      stateFor: (day) => {
        const current = selected() ?? { from: null, to: null };
        const from = current.from ? startOfDay(current.from) : null;
        const to = current.to ? startOfDay(current.to) : null;
        const hover = hovered();

        // While only the start is set, hovering previews the range in either
        // direction (the pending end can be before the start).
        let previewFrom = from;
        let previewTo = to;
        if (from && !to && hover) {
          if (hover < from) {
            previewFrom = hover;
            previewTo = from;
          } else {
            previewTo = hover;
          }
        }

        return {
          rangeStart: sameDay(day, from),
          rangeEnd: sameDay(day, to),
          inRange:
            !!previewFrom &&
            !!previewTo &&
            day > previewFrom &&
            day < previewTo,
        };
      },
      onPick: pick,
      onHover: (day) => hovered(day),
    });

  return h(
    "div",
    {
      ...rest,
      class: mergeClass(
        mergeClass(calendarStyles({ size }), "ig-calendar--range"),
        cls,
      ),
    },
    [
      calendarNav({
        getView: view.read,
        setView: view.write,
        locale,
      }),
      h(
        "div",
        { class: "ig-calendar-weekdays" },
        () =>
          weekdays(locale, weekStart()).map((d) =>
            h(
              "span",
              { class: "ig-calendar-weekday", "aria-hidden": "true" },
              d,
            ),
          ),
      ),
      h("div", { class: "ig-calendar-body" }, () => renderGrid()),
      ...(time
        ? ([
            hourSlider({
              label: t("ig.from"),
              value: () => fromHour(),
              onChange: (h) => setEndpointHour("from", h),
              locale,
            }),
            hourSlider({
              label: t("ig.to"),
              value: () => toHour(),
              onChange: (h) => setEndpointHour("to", h),
              locale,
            }),
          ] as Element[])
        : []),
    ],
  );
}
