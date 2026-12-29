import "./dom-setup.ts";
import { describe, expect, test } from "bun:test";
import { signal, unmount } from "ignajs";
import { Calendar, CalendarRange, type DateRange } from "../src/components/calendar.ts";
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
