import { h, signal, untrack } from "ignajs";
import type { Child, PropValue } from "ignajs";
import { cn, mergeClass } from "../core/cn.ts";
import { cva } from "../core/variants.ts";
import { useStateValue } from "../core/state.ts";
import { pickerShell, type PickerTrigger } from "./_picker.ts";
import {
  Calendar,
  CalendarRange,
  mirrorControlledRange,
  type CalendarView,
  type DateRange,
  type WeekStart,
  type YearMonth,
} from "./calendar.ts";
import { Icon } from "./icon.ts";
import { t } from "../lang/index.ts";
import { formatDate } from "../lang/format.ts";

const CALENDAR_SVG = (): Element => Icon({ name: "calendar", size: 16 });

export type DatePickerSize = "sm" | "default" | "lg";

const datePickerStyles = cva("ig-datepicker-trigger", {
  variants: {
    size: {
      sm: "ig-datepicker--sm",
      lg: "ig-datepicker--lg",
    },
  },
});

export interface DatePickerProps {
  value?: PropValue<Date | null>;
  onValueChange?: (date: Date) => void;
  placeholder?: string;
  locale?: string;
  /** First day of the week (0 = Sunday … 6 = Saturday). Default 1 (Monday). */
  weekStartsOn?: WeekStart | (() => WeekStart);
  /** "month" (default): day grid; "year": month picker that picks the 1st of that month. */
  view?: CalendarView;
  /** Year view: called with the picked month as a half-open range (1st 00:00 → next month 1st 00:00). */
  onMonthRange?: (range: DateRange) => void;
  size?: PropValue<DatePickerSize>;
  /** Show an hour slider (0–23, step 1h) below the calendar; picked dates carry the hour. Ignored in year view. */
  time?: boolean;
  class?: PropValue<string>;
  /** Custom trigger element, or builder receiving the open state and formatted label/value. */
  trigger?: PickerTrigger<Date | null>;
  /** Controlled open state. */
  open?: PropValue<boolean>;
  onOpenChange?: (open: boolean) => void;
  [key: string]: unknown;
}

/** DatePicker — Calendar in a popover, with formatted trigger. */
export function DatePicker(props: DatePickerProps = {}): Element {
  const {
    value,
    onValueChange,
    placeholder,
    locale,
    weekStartsOn,
    view = "month",
    onMonthRange,
    size,
    time,
    class: cls,
    trigger,
    open,
    onOpenChange,
    ...rest
  } = props;

  const state = useStateValue<Date | null>(
    value,
    null,
    onValueChange ? (v) => v !== null && onValueChange(v) : undefined,
  );

  return pickerShell<Date | null>({
    trigger,
    open,
    onOpenChange,
    isPlaceholder: () => state.read() === null,
    value: () => state.read(),
    label: () =>
      state.read()
        ? formatDate(state.read() as Date, locale, time)
        : (placeholder ?? ""),
    renderDefaultTrigger: (pickerState) =>
      h(
        "button",
        {
          type: "button",
          class: mergeClass(datePickerStyles({ size }), cls),
          ...rest,
        },
        [
          CALENDAR_SVG(),
          h(
            "span",
            {
              class: () =>
                pickerState.isPlaceholder()
                  ? "ig-datepicker-placeholder"
                  : "ig-datepicker-value",
            },
            pickerState.label,
          ),
        ],
      ) as HTMLButtonElement,
    panel: (close, open) =>
      h(
        "div",
        { class: "ig-datepicker-panel", role: "dialog", tabindex: "-1" },
        view === "year"
          ? Calendar({
              view: "year",
              value: () => state.read(),
              onValueChange: (ym: YearMonth) => {
                state.write(new Date(ym.year, ym.month, 1));
                close();
              },
              onMonthRange,
              open,
              locale,
              size,
            })
          : Calendar({
              value: () => state.read(),
              onValueChange: (date: Date) => {
                state.write(date);
                // With `time` the hour slider lives in this panel; keep it open so
                // the user can set the hour, then dismiss via outside-click/Escape.
                if (!time) close();
              },
              open,
              locale,
              weekStartsOn,
              time,
              size,
            }),
      ) as HTMLElement,
  });
}

export interface DateRangePreset {
  label: Child;
  /** A fixed range, or a function evaluated on click (e.g. "today"). */
  range: DateRange | (() => DateRange);
}

export interface DatePickerRangeProps {
  value?: PropValue<DateRange | null>;
  onValueChange?: (range: DateRange) => void;
  placeholder?: string;
  locale?: string;
  /** First day of the week (0 = Sunday … 6 = Saturday). Default 1 (Monday). */
  weekStartsOn?: WeekStart | (() => WeekStart);
  /** Quick range choices rendered beside the calendar. */
  presets?: DateRangePreset[];
  size?: PropValue<DatePickerSize>;
  /** Show hour sliders (0–23, step 1h) below the calendar — one per endpoint. */
  time?: boolean;
  class?: PropValue<string>;
  /** Custom trigger element, or builder receiving the open state and formatted label/value. */
  trigger?: PickerTrigger<DateRange | null>;
  /** Controlled open state. */
  open?: PropValue<boolean>;
  onOpenChange?: (open: boolean) => void;
  [key: string]: unknown;
}

/**
 * DatePickerRange — start/end picker with optional preset ranges.
 *
 *   const range = signal<DateRange | null>(null);
 *   DatePickerRange({
 *     value: range,
 *     onValueChange: (r) => range(r),
 *     presets: [
 *       { label: "Últimos 7 días", range: () => ({ from: daysAgo(6), to: today() }) },
 *     ],
 *   })
 */
export function DatePickerRange(props: DatePickerRangeProps = {}): Element {
  const {
    value,
    onValueChange,
    placeholder,
    locale,
    weekStartsOn,
    presets,
    size,
    time,
    class: cls,
    trigger,
    open,
    onOpenChange,
    ...rest
  } = props;

  const controlled = typeof value === "function";
  // Untrack the seeding read: initializing state must not subscribe the caller's
  // reactive scope, or building this component inside a binding that tracks the
  // value would recreate it (and close any open popup) on every change.
  const selected = signal<DateRange | null>(
    untrack(() => (controlled ? (value as () => DateRange | null)() : (value ?? null))),
  );

  if (controlled) {
    // Optimistic mirror: a controlled parent that does not echo the new range
    // back yet must not block the second click (start -> end). Keep the local
    // draft unless the external range actually changes.
    mirrorControlledRange(
      () => (value as () => DateRange | null)(),
      (next) => selected(next),
    );
  }

  const write = (range: DateRange): void => {
    selected(range);
    onValueChange?.(range);
  };

  const label = (): string => {
    const range = selected();
    if (!range || (!range.from && !range.to)) return placeholder ?? "";
    if (range.from && range.to) {
      return `${formatDate(range.from, locale, time)} – ${formatDate(range.to, locale, time)}`;
    }
    return `${formatDate((range.from ?? range.to) as Date, locale, time)} – …`;
  };

  const hasValue = (): boolean => {
    const range = selected();
    return !!range && (!!range.from || !!range.to);
  };

  return pickerShell<DateRange | null>({
    trigger,
    open,
    onOpenChange,
    isPlaceholder: () => !hasValue(),
    value: () => selected(),
    label,
    renderDefaultTrigger: (pickerState) =>
      h(
        "button",
        {
          type: "button",
          class: mergeClass(
            datePickerStyles({}),
            mergeClass("ig-datepicker-trigger--range", cls),
          ),
          ...rest,
        },
        [
          CALENDAR_SVG(),
          h(
            "span",
            {
              class: () =>
                pickerState.isPlaceholder()
                  ? "ig-datepicker-placeholder"
                  : "ig-datepicker-value",
            },
            pickerState.label,
          ),
        ],
      ) as HTMLButtonElement,
    panel: (close, open) => {
      const apply = (range: DateRange): void => {
        write(range);
        // With `time` the hour sliders live in this panel; keep it open until
        // both endpoints have their hour, then dismiss via outside-click/Escape.
        if (range.from && range.to && !time) close();
      };

      const calendar = CalendarRange({
        value: () => selected(),
        onValueChange: apply,
        open,
        locale,
        weekStartsOn,
        time,
        size,
      });

      const presetColumn =
        presets && presets.length > 0
          ? h(
              "div",
              {
                class: "ig-range-presets",
                role: "group",
                "aria-label": t("ig.quickRanges"),
              },
              presets.map((preset) =>
                h(
                  "button",
                  {
                    type: "button",
                    class: "ig-range-preset",
                    onclick: () =>
                      apply(
                        typeof preset.range === "function"
                          ? preset.range()
                          : preset.range,
                      ),
                  },
                  preset.label,
                ),
              ),
            )
          : null;

      return h(
        "div",
        {
          class: cn(
            "ig-datepicker-panel",
            "ig-datepicker-panel--range",
            presetColumn && "has-presets",
          ),
          role: "dialog",
          tabindex: "-1",
        },
        [presetColumn, h("div", { class: "ig-datepicker-calendar" }, calendar)],
      ) as HTMLElement;
    },
  });
}
