import { signal } from "ignajs";
import type { PropValue } from "ignajs";
import { useStateValue } from "./state.ts";

/** Shared controls for multi/single expandable collections. */
export interface ExpandedSetControls {
  /** Current open keys as an array (single mode returns zero or one). */
  openKeys: () => string[];
  /** `fallback` applies when a key has no explicit override (e.g. Sidebar group defaults). */
  isOpen: (key: string, fallback?: boolean) => boolean;
  /** Explicitly open/close one key. In single mode opening replaces the current key. */
  setOpen: (key: string, open: boolean) => void;
  open: (key: string) => void;
  close: (key: string) => void;
  /** Toggles one key; in single mode respects `collapsible`. */
  toggle: (key: string, fallback?: boolean) => void;
}

export interface ExpandedSetOptions {
  /** Controlled keys (getter) or seed array (plain value). */
  value?: PropValue<string[]>;
  /** Initial keys used when uncontrolled (supports untracked dynamic seeds). */
  seed?: string[];
  multiple?: true;
  onChange?: (keys: string[]) => void;
}

export interface SingleExpandedOptions {
  /** Controlled key (getter) or seed value (plain value). */
  value?: PropValue<string | null>;
  /** Initial key used when uncontrolled. */
  seed?: string[];
  multiple: false;
  /** When false, toggling the open key keeps it open. Default true. */
  collapsible?: boolean;
  onChange?: (key: string | null) => void;
}

/**
 * Creates the open/closed set used by Accordion, Menu and Tree. Supports both
 * a set of keys and a single collapsible key while keeping controlled and
 * uncontrolled behavior in one place.
 */
export function createExpandedSet(options: SingleExpandedOptions): ExpandedSetControls;
export function createExpandedSet(options?: ExpandedSetOptions): ExpandedSetControls;
export function createExpandedSet(
  options: ExpandedSetOptions | SingleExpandedOptions = {},
): ExpandedSetControls {
  if (options.multiple === false) {
    const opts = options as SingleExpandedOptions;
    const state = useStateValue<string | null>(opts.value, opts.seed?.[0] ?? null, opts.onChange);
    const isOpen = (key: string): boolean => state.read() === key;
    const setOpen = (key: string, open: boolean): void => {
      if (open) state.write(key);
      else if (state.read() === key) state.write(null);
    };
    const toggle = (key: string): void => {
      if (state.read() === key) {
        if (opts.collapsible !== false) state.write(null);
      } else {
        state.write(key);
      }
    };
    return {
      openKeys: () => {
        const current = state.read();
        return current == null ? [] : [current];
      },
      isOpen,
      setOpen,
      open: (key) => setOpen(key, true),
      close: (key) => setOpen(key, false),
      toggle,
    };
  }

  const opts = options as ExpandedSetOptions;
  const controlled = typeof opts.value === "function";
  const readControlled = controlled ? (opts.value as () => string[]) : null;
  const initialKeys = controlled
    ? []
    : ((opts.value as string[] | undefined) ?? opts.seed ?? []);
  // Map stores explicit open/closed overrides, so a key closed by the user
  // stays closed even when a fallback (Sidebar's defaultOpen/active) says open.
  const overrides = signal<Record<string, boolean>>(
    Object.fromEntries(initialKeys.map((key) => [key, true])),
  );

  const openKeysFrom = (map: Record<string, boolean>): string[] =>
    Object.keys(map).filter((key) => map[key]);

  const currentKeys = (): string[] => {
    if (readControlled) {
      const value = readControlled();
      return Array.isArray(value) ? value : [];
    }
    return openKeysFrom(overrides());
  };

  const isOpen = (key: string, fallback = false): boolean => {
    if (readControlled) return currentKeys().includes(key);
    const map = overrides();
    return Object.prototype.hasOwnProperty.call(map, key) ? map[key]! : fallback;
  };

  const setOpen = (key: string, open: boolean): void => {
    if (readControlled) {
      const current = currentKeys();
      const has = current.includes(key);
      if (open === has) return;
      opts.onChange?.(open ? [...current, key] : current.filter((item) => item !== key));
      return;
    }
    const map = overrides();
    if (Object.prototype.hasOwnProperty.call(map, key) && map[key] === open) return;
    const previousKeys = openKeysFrom(map);
    const nextMap = { ...map, [key]: open };
    overrides(nextMap);
    const nextKeys = openKeysFrom(nextMap);
    const changed =
      previousKeys.length !== nextKeys.length ||
      previousKeys.some((item, index) => item !== nextKeys[index]);
    if (changed) opts.onChange?.(nextKeys);
  };

  const toggle = (key: string, fallback = false): void =>
    setOpen(key, !isOpen(key, fallback));

  return {
    openKeys: currentKeys,
    isOpen,
    setOpen,
    open: (key) => setOpen(key, true),
    close: (key) => setOpen(key, false),
    toggle,
  };
}
