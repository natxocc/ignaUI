export type RovingOrientation = "horizontal" | "vertical" | "both";

export interface RovingOptions {
  /** Items in DOM order; disabled entries are filtered by the primitive. */
  items: () => HTMLElement[];
  /** Arrow keys accepted by the group. Default `both` (all four arrows). */
  orientation?: RovingOrientation;
  /** Wrap around at the ends. Default true. */
  wrap?: boolean;
  /** Override the default disabled detection (`disabled` attribute / aria-disabled). */
  isDisabled?: (el: HTMLElement) => boolean;
  /** Runs after focus moves (in addition to any focus listener on the item). */
  onFocus?: (el: HTMLElement, index: number) => void;
}

export interface RovingControls {
  /** Enabled items currently considered by the primitive. */
  items: () => HTMLElement[];
  focusAt: (index: number) => void;
  move: (delta: number) => void;
  /** Handles arrows, Home and End. Returns true when the event was consumed. */
  onKeyDown: (e: KeyboardEvent) => boolean;
}

const defaultIsDisabled = (el: HTMLElement): boolean =>
  el.hasAttribute("disabled") || el.getAttribute("aria-disabled") === "true";

/**
 * Roving focus for toolbars, tablists, menus and similar item groups.
 * Only moves DOM focus: activation, selection and expansion stay in the
 * component that owns the items.
 */
export function createRoving(options: RovingOptions): RovingControls {
  const orientation = options.orientation ?? "both";
  const wrap = options.wrap !== false;
  const isDisabled = options.isDisabled ?? defaultIsDisabled;

  const enabled = (): HTMLElement[] =>
    options.items().filter((el) => el != null && !isDisabled(el));

  const focusAt = (index: number): void => {
    const list = enabled();
    if (list.length === 0) return;
    const target = wrap
      ? ((index % list.length) + list.length) % list.length
      : Math.max(0, Math.min(list.length - 1, index));
    const el = list[target];
    if (!el) return;
    el.focus();
    options.onFocus?.(el, target);
  };

  const move = (delta: number): void => {
    const list = enabled();
    if (list.length === 0) return;
    const active = document.activeElement as HTMLElement | null;
    const at = active ? list.indexOf(active) : -1;
    if (at < 0) {
      focusAt(delta > 0 ? 0 : list.length - 1);
      return;
    }
    const next = at + delta;
    if (!wrap && (next < 0 || next >= list.length)) return;
    focusAt(next);
  };

  const acceptsHorizontal = orientation !== "vertical";
  const acceptsVertical = orientation !== "horizontal";

  const onKeyDown = (e: KeyboardEvent): boolean => {
    const list = enabled();
    if (list.length === 0) return false;

    let delta = 0;
    if (e.key === "ArrowRight" && acceptsHorizontal) delta = 1;
    else if (e.key === "ArrowLeft" && acceptsHorizontal) delta = -1;
    else if (e.key === "ArrowDown" && acceptsVertical) delta = 1;
    else if (e.key === "ArrowUp" && acceptsVertical) delta = -1;
    else if (e.key === "Home") {
      e.preventDefault();
      focusAt(0);
      return true;
    } else if (e.key === "End") {
      e.preventDefault();
      focusAt(list.length - 1);
      return true;
    } else {
      return false;
    }

    e.preventDefault();
    move(delta);
    return true;
  };

  return { items: enabled, focusAt, move, onKeyDown };
}
