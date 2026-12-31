import "./dom-setup.ts";
import { describe, expect, test } from "bun:test";
import { signal, unmount } from "ignajs";
import { Calendar, CalendarRange, type DateRange, type YearMonth } from "../src/components/calendar.ts";
import { DatePicker, DatePickerRange } from "../src/components/date-picker.ts";

const monthLabel = (root: ParentNode): string => {
  const name = root.querySelector(".ig-calendar-month-name")?.textContent ?? "";
  const year = root.querySelector(".ig-calendar-year")?.textContent ?? "";
  return `${name} ${year}`;
};

const nextMonthButton = (): HTMLButtonElement =>
  document.querySelector<HTMLButtonElement>(
    ".ig-calendar-nav-group:last-child .ig-calendar-nav-btn",
  )!;

const cleanup = (el: Element): void => {
  unmount(el);
  document.body.innerHTML = "";
};

describe("Calendar month view", () => {
  test("seeds the displayed month from the value", () => {
    const el = Calendar({
      value: new Date(2024, 4, 15),
      locale: "en-US",
    }) as unknown as HTMLElement;
    expect(monthLabel(el)).toBe("May 2024");
  });

  test("starts weeks on Monday by default", () => {
    const el = Calendar({ locale: "en-US" }) as unknown as HTMLElement;
    const first = el.querySelector(".ig-calendar-weekday")?.textContent;
    expect(first).toBe("Mon");
  });

  test("seeds CalendarRange from its start date, falling back to the end", () => {
    const fromStart = CalendarRange({
      value: { from: new Date(2019, 2, 10), to: new Date(2019, 3, 2) },
      locale: "en-US",
    }) as unknown as HTMLElement;
    expect(monthLabel(fromStart)).toBe("March 2019");

    const fromEnd = CalendarRange({
      value: { from: null, to: new Date(2021, 8, 4) },
      locale: "en-US",
    }) as unknown as HTMLElement;
    expect(monthLabel(fromEnd)).toBe("September 2021");
  });
});

describe("Calendar year view", () => {
  const yearTitle = (root: ParentNode): string =>
    root.querySelector(".ig-calendar-year-title")?.textContent ?? "";

  test("shows the year with 12 month buttons and steps years with single chevrons", () => {
    const el = Calendar({
      view: "year",
      defaultMonth: new Date(2024, 0, 1),
      locale: "en-US",
    }) as unknown as HTMLElement;
    const months = [...el.querySelectorAll<HTMLButtonElement>(".ig-calendar-month-btn")];
    expect(yearTitle(el)).toBe("2024");
    expect(months).toHaveLength(12);
    expect(months.map((m) => m.textContent)).toEqual([
      "Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
    ]);

    const [prev, next] = [...el.querySelectorAll<HTMLButtonElement>(".ig-calendar-nav .ig-calendar-nav-btn")];
    next!.click();
    expect(yearTitle(el)).toBe("2025");
    prev!.click();
    prev!.click();
    expect(yearTitle(el)).toBe("2023");
  });

  test("emits { year, month } and the month DateRange", () => {
    const picked: YearMonth[] = [];
    const ranges: DateRange[] = [];
    const value = signal<Date | null>(new Date(2024, 0, 15));
    const el = Calendar({
      view: "year",
      value,
      onValueChange: (ym) => {
        picked.push(ym);
        value(new Date(ym.year, ym.month, 1));
      },
      onMonthRange: (range) => ranges.push(range),
      locale: "en-US",
    }) as unknown as HTMLElement;
    const buttons = [...el.querySelectorAll<HTMLButtonElement>(".ig-calendar-month-btn")];
    buttons[4]!.click();
    expect(picked).toEqual([{ year: 2024, month: 4 }]);
    expect(ranges).toHaveLength(1);
    expect(ranges[0]!.from?.getTime()).toBe(new Date(2024, 4, 1, 0, 0, 0).getTime());
    expect(ranges[0]!.to?.getTime()).toBe(new Date(2024, 5, 1, 0, 0, 0).getTime());
  });

  test("disables months outside min/max", () => {
    const el = Calendar({
      view: "year",
      defaultMonth: new Date(2024, 0, 1),
      min: new Date(2024, 2, 15),
      max: new Date(2024, 8, 10),
    }) as unknown as HTMLElement;
    const disabled = [...el.querySelectorAll<HTMLButtonElement>(".ig-calendar-month-btn")]
      .map((m) => m.disabled);
    expect(disabled).toEqual([
      true, true, false,
      false, false, false,
      false, false, false,
      true, true, true,
    ]);
  });
});

describe("DatePicker month navigation", () => {
  test("opens on the value's month and snaps back on reopen", () => {
    const date = signal<Date | null>(new Date(2020, 0, 15));
    const el = DatePicker({
      value: date,
      onValueChange: (d) => date(d),
      locale: "en-US",
    }) as unknown as HTMLElement;
    document.body.append(el);
    const trigger = el.querySelector<HTMLElement>(".ig-datepicker-trigger")!;

    trigger.click();
    expect(monthLabel(document)).toBe("January 2020");

    nextMonthButton().click();
    expect(monthLabel(document)).toBe("February 2020");

    trigger.click();
    trigger.click();
    expect(monthLabel(document)).toBe("January 2020");

    cleanup(el);
  });

  test("follows an external value change on reopen", () => {
    const date = signal<Date | null>(new Date(2020, 0, 15));
    const el = DatePicker({
      value: date,
      onValueChange: (d) => date(d),
      locale: "en-US",
    }) as unknown as HTMLElement;
    document.body.append(el);
    const trigger = el.querySelector<HTMLElement>(".ig-datepicker-trigger")!;

    trigger.click();
    trigger.click();
    date(new Date(2022, 10, 3));
    trigger.click();
    expect(monthLabel(document)).toBe("November 2022");

    cleanup(el);
  });
});

describe("DatePicker year view", () => {
  test("picks the 1st of the selected month, emits the month range and closes the panel", () => {
    const date = signal<Date | null>(new Date(2024, 0, 15));
    const ranges: DateRange[] = [];
    const el = DatePicker({
      view: "year",
      value: date,
      onValueChange: (d) => date(d),
      onMonthRange: (range) => ranges.push(range),
      locale: "en-US",
    }) as unknown as HTMLElement;
    document.body.append(el);
    const trigger = el.querySelector<HTMLElement>(".ig-datepicker-trigger")!;

    trigger.click();
    expect(document.querySelector(".ig-calendar-year-title")?.textContent).toBe("2024");
    const months = [...document.querySelectorAll<HTMLButtonElement>(".ig-calendar-month-btn")];
    expect(months).toHaveLength(12);
    months[4]!.click();
    expect(date()?.getTime()).toBe(new Date(2024, 4, 1).getTime());
    expect(ranges).toHaveLength(1);
    expect(ranges[0]!.from?.getTime()).toBe(new Date(2024, 4, 1, 0, 0, 0).getTime());
    expect(ranges[0]!.to?.getTime()).toBe(new Date(2024, 5, 1, 0, 0, 0).getTime());
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(el.querySelector(".ig-datepicker-value")?.textContent).toBe("May 1, 2024");

    cleanup(el);
  });
});

describe("DatePickerRange month navigation", () => {
  test("opens on the start month and resets to the new range on reopen", () => {
    const range = signal<DateRange | null>({
      from: new Date(2019, 2, 10),
      to: new Date(2019, 4, 2),
    });
    const el = DatePickerRange({
      value: range,
      onValueChange: (r) => range(r),
      locale: "en-US",
    }) as unknown as HTMLElement;
    document.body.append(el);
    const trigger = el.querySelector<HTMLElement>(".ig-datepicker-trigger")!;

    trigger.click();
    expect(monthLabel(document)).toBe("March 2019");

    nextMonthButton().click();
    expect(monthLabel(document)).toBe("April 2019");

    trigger.click();
    range({ from: new Date(2023, 7, 1), to: new Date(2023, 8, 1) });
    trigger.click();
    expect(monthLabel(document)).toBe("August 2023");

    cleanup(el);
  });
});
