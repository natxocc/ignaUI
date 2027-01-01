import { h } from "ignajs";
import type { Child } from "ignajs";
import { enabledItems } from "../core/collection.ts";
import { createRoving } from "../primitives/roving.ts";

export interface OptionListClasses {
  menu?: string;
  option?: string;
}

export interface OptionListOptions<T> {
  /** Menu id used by the trigger's `aria-controls`. */
  id: string;
  items: () => T[];
  /** Stable value written to `data-value` and used to find the selected row. */
  valueOf: (item: T) => string;
  isDisabled?: (item: T) => boolean;
  isSelected: (item: T) => boolean;
  onChoose: (item: T, event: MouseEvent) => void;
  /** Row contents (icon, label, check indicator…). */
  renderContent: (item: T) => Child;
  multiple?: boolean;
  classes?: OptionListClasses;
  tag?: "ul" | "div";
}

export interface OptionListControls {
  menu: HTMLElement;
  visibleOptions: () => HTMLElement[];
  focusIndex: (index: number) => void;
  /** Focus the selected option if present, otherwise the first enabled one. */
  focusInitial: (selectedValues: string[]) => void;
  /**
   * Attach listbox keyboard navigation (arrows, Home/End, Enter/Space,
   * typeahead, Tab). Returns the teardown callback.
   */
  bindKeyboard: (onTab?: () => void) => () => void;
}

/**
 * Shared listbox rendering and keyboard behavior for Select-style option
 * lists. The component owns the trigger, selection state and row content.
 */
export function createOptionList<T>(options: OptionListOptions<T>): OptionListControls {
  const isDisabled = options.isDisabled ?? (() => false);

  const visibleOptions = (): HTMLElement[] =>
    Array.from(menu.querySelectorAll<HTMLElement>('[role="option"]')).filter(
      (el) => !el.hasAttribute("data-disabled"),
    );

  const focusIndex = (index: number): void => {
    const opts = visibleOptions();
    if (opts.length === 0) {
      menu.focus();
      return;
    }
    const el = opts[((index % opts.length) + opts.length) % opts.length];
    el?.focus();
  };

  const menu = h(
    options.tag ?? "ul",
    {
      class: options.classes?.menu,
      role: "listbox",
      id: options.id,
      tabindex: "-1",
      "aria-multiselectable": options.multiple ? "true" : undefined,
    },
    () =>
      options.items().map((item) => {
        const disabled = isDisabled(item);
        return h(
          "li",
          {
            role: "option",
            class: options.classes?.option,
            "aria-selected": () => (options.isSelected(item) ? "true" : "false"),
            "aria-disabled": disabled ? "true" : undefined,
            "data-value": options.valueOf(item),
            "data-disabled": disabled ? "" : undefined,
            tabindex: "-1",
            onclick: (e: MouseEvent) => {
              e.stopPropagation();
              if (disabled) return;
              options.onChoose(item, e);
            },
          },
          options.renderContent(item),
        );
      }),
  ) as HTMLElement;

  const focusInitial = (selectedValues: string[]): void => {
    const list = options.items();
    const selectedAt = list.findIndex((item) =>
      selectedValues.includes(options.valueOf(item)),
    );
    let initial = 0;
    if (selectedAt >= 0) {
      initial = enabledItems(list.slice(0, selectedAt), isDisabled).length;
    }
    focusIndex(initial);
  };

  const bindKeyboard = (onTab?: () => void): (() => void) => {
    const roving = createRoving({
      items: visibleOptions,
      orientation: "vertical",
    });
    let buffer = "";
    let bufferTimer: ReturnType<typeof setTimeout> | undefined;

    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        const opts = visibleOptions();
        const current = document.activeElement as HTMLElement | null;
        const el = current && opts.includes(current) ? current : opts[0];
        el?.click();
        return;
      }
      if (e.key === "Tab") {
        onTab?.();
        return;
      }
      if (roving.onKeyDown(e)) return;
      if (e.key.length === 1) {
        buffer += e.key.toLowerCase();
        if (bufferTimer !== undefined) clearTimeout(bufferTimer);
        bufferTimer = setTimeout(() => {
          buffer = "";
          bufferTimer = undefined;
        }, 400);
        const match = visibleOptions().find((el) =>
          (el.textContent ?? "").trim().toLowerCase().startsWith(buffer),
        );
        match?.focus();
      }
    };

    menu.addEventListener("keydown", onKeyDown);
    return () => {
      menu.removeEventListener("keydown", onKeyDown);
      if (bufferTimer !== undefined) clearTimeout(bufferTimer);
    };
  };

  return { menu, visibleOptions, focusIndex, focusInitial, bindKeyboard };
}
