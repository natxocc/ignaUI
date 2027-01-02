import { effect, h, signal } from "ignajs";
import { readProp } from "../core/props.ts";
import type { Child, PropValue } from "ignajs";
import { cn, mergeClass } from "../core/cn.ts";
import { fold } from "../core/text.ts";
import { firstEnabledIndex, lastEnabledIndex, nextEnabledIndex } from "../core/collection.ts";
import { onCleanup, uid } from "../primitives/dom.ts";
import { Dialog } from "./dialog.ts";
import { Icon } from "./icon.ts";
import { highlightText } from "./_highlight.ts";
import { t } from "../lang/index.ts";

export interface CommandItem {
  value: string;
  label: string;
  group?: string;
  icon?: Child;
  /** Rendered as the row's trailing meta text; may include rich children (e.g. a colored badge). */
  shortcut?: Child;
  disabled?: boolean;
  /** Marks the row as selected (check indicator); used by Combobox multiple. */
  checked?: boolean;
  /** Synthetic row rendered by the `onCreate` option. */
  create?: boolean;
  onSelect?: (value: string) => void;
  /** When set, renders a delete button that removes a user-created row. */
  onDelete?: (value: string) => void;
}

export interface CommandProps {
  items: PropValue<CommandItem[]>;
  placeholder?: string;
  empty?: PropValue<string>;
  onSelect?: (value: string) => void;
  /** Adds a row for the typed value when no item matches it. */
  onCreate?: (value: string) => void;
  /** Label for that row. Defaults to `Crear «value»`. */
  createLabel?: (value: string) => string;
  /** Notified of every query change (raw text, before any debounce). */
  onQueryChange?: (query: string) => void;
  /** Set false when filtering is done externally (e.g. remote search). */
  filter?: boolean;
  /** Defaults true: selecting an item clears the query (and notifies "").
   * Set false to keep the typed text across selections (multiple mode). */
  clearQueryOnSelect?: boolean;
  /** Grow to fit the longest row when wider than the container, capped to the viewport. */
  autosize?: boolean;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const SEARCH_SVG = (): Element =>
  Icon({ name: "search", size: 16, class: "ig-command-search-icon" });

const PLUS_SVG = (): Element => Icon({ name: "plus", size: 14 });

const CHECK_SVG = (): Element => Icon({ name: "check", size: 16 });

/**
 * Command — searchable command palette. Plain inline component; wrap it with
 * CommandDialog for a modal palette.
 */
export function Command(props: CommandProps): Element {
  const {
    items,
    placeholder,
    empty,
    onSelect,
    onCreate,
    createLabel,
    onQueryChange,
    filter = true,
    clearQueryOnSelect = true,
    autosize = false,
    class: cls,
    ...rest
  } = props;

  const query = signal("");
  const active = signal(0);
  const listId = uid("ig-command");

  // `items` may be a getter (remote search replaces the list on every query).
  const currentItems = (): CommandItem[] =>
    readProp(items);

  const filtered = (): CommandItem[] => {
    const all = currentItems();
    const raw = query().trim();
    const q = fold(raw);
    // Accent- and case-insensitive match on label and value: typing "garcia"
    // finds "García" and vice versa. Skipped when filtering is external.
    const list =
      filter && q
        ? all.filter(
            (item) =>
              fold(item.label).includes(q) || fold(item.value).includes(q),
          )
        : all;

    if (!onCreate || !raw) return list;
    const exists = all.some(
      (item) => fold(item.label) === q || fold(item.value) === q,
    );
    if (exists) return list;

    return [
      ...list,
      {
        value: raw,
        label: createLabel ? createLabel(raw) : `Crear «${raw}»`,
        create: true,
        onSelect: onCreate,
      },
    ];
  };

  const choose = (item: CommandItem | undefined): void => {
    if (!item || item.disabled) return;
    item.onSelect?.(item.value);
    onSelect?.(item.value);
    if (clearQueryOnSelect && query()) {
      query("");
      active(0);
      onQueryChange?.("");
    }
  };

  const scrollActive = (): void => {
    requestAnimationFrame(() => {
      document
        .querySelector(`#${listId} .ig-command-item.is-active`)
        ?.scrollIntoView({ block: "nearest" });
    });
  };

  const move = (dir: 1 | -1): void => {
    const list = filtered();
    if (list.length === 0) return;
    const index = nextEnabledIndex(list, active(), dir);
    if (index >= 0) {
      active(index);
      scrollActive();
    }
  };

  const edge = (from: "start" | "end"): void => {
    const list = filtered();
    const index =
      from === "start" ? firstEnabledIndex(list) : lastEnabledIndex(list);
    if (index >= 0) {
      active(index);
      scrollActive();
    }
  };

  const onKeyDown = (e: KeyboardEvent): void => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      move(1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      move(-1);
    } else if (e.key === "Home") {
      e.preventDefault();
      edge("start");
    } else if (e.key === "End") {
      e.preventDefault();
      edge("end");
    } else if (e.key === "Enter") {
      e.preventDefault();
      choose(filtered()[active()]);
    }
  };

  const renderList = (): Element => {
    const visible = filtered();
    if (visible.length === 0) {
      const msg = readProp(empty);
      return h("div", { class: "ig-command-empty" }, msg ?? t("ig.noResults"));
    }

    const nodes: Element[] = [];
    const rawQuery = query().trim();
    let lastGroup: string | undefined;
    visible.forEach((item, index) => {
      if (item.group && item.group !== lastGroup) {
        nodes.push(h("div", { class: "ig-command-heading" }, item.group));
        lastGroup = item.group;
      }
      nodes.push(
        h(
          "div",
          {
            role: "option",
            class: () =>
              cn(
                "ig-command-item",
                item.create && "is-create",
                active() === index && "is-active",
              ),
            "data-command-item": item.value,
            "data-disabled": item.disabled ? "" : undefined,
            "data-checked": item.checked ? "" : undefined,
            "aria-selected": () => (active() === index ? "true" : "false"),
            "aria-disabled": item.disabled ? "true" : undefined,
            onmousemove: () => {
              if (!item.disabled) active(index);
            },
            onclick: () => choose(item),
          },
          [
            item.create
              ? h("span", { class: "ig-command-icon" }, PLUS_SVG())
              : item.icon
                ? h("span", { class: "ig-command-icon" }, item.icon)
                : null,
            h(
              "span",
              { class: "ig-command-label" },
              highlightText(item.label, rawQuery, "ig-command-highlight") as Child,
            ),
            item.checked
              ? h("span", { class: "ig-command-check" }, CHECK_SVG())
              : null,
            item.shortcut
              ? h("span", { class: "ig-command-shortcut" }, item.shortcut)
              : null,
            item.onDelete
              ? h(
                  "button",
                  {
                    type: "button",
                    class: "ig-command-delete",
                    title: () => t("ig.delete")(),
                    "aria-label": () => t("ig.delete")(),
                    // Keep focus in the search input while clicking delete.
                    onmousedown: (event: Event) => event.preventDefault(),
                    onclick: (event: Event) => {
                      event.stopPropagation();
                      item.onDelete?.(item.value);
                    },
                  },
                  Icon({ name: "trash-2", size: 14 }),
                )
              : null,
          ],
        ),
      );
    });

    return h(
      "div",
      { class: "ig-command-list", role: "listbox", id: listId },
      nodes,
    );
  };

  const input = h("input", {
    class: "ig-command-input",
    type: "search",
    placeholder,
    value: () => query(),
    "aria-controls": listId,
    "aria-autocomplete": "list",
    "data-autofocus": "",
    oninput: (e: Event) => {
      const raw = (e.target as HTMLInputElement).value;
      query(raw);
      active(0);
      onQueryChange?.(raw);
    },
    onkeydown: onKeyDown,
  });

  const root = h(
    "div",
    { ...rest, class: mergeClass(cn("ig-command", autosize && "is-autosize"), cls) },
    [
      h("div", { class: "ig-command-input-wrap" }, [SEARCH_SVG(), input]),
      h("div", { class: "ig-command-content" }, () => renderList()),
    ],
  ) as HTMLElement;

  if (autosize) {
    // Inline counterpart of popper's autosize: the whole palette (input +
    // list) grows to its content instead of being squeezed by a narrow
    // container. Measure with `max-content`, then pin an explicit width
    // clamped between the container width and the viewport.
    const PADDING = 8;
    let raf = 0;
    const measure = (): void => {
      raf = 0;
      if (!root.isConnected) return;
      const containerWidth = root.parentElement?.clientWidth ?? 0;
      root.style.width = "max-content";
      const contentWidth = root.offsetWidth;
      const viewportWidth = document.documentElement.clientWidth;
      const cap = viewportWidth > 0 ? Math.max(0, viewportWidth - PADDING * 2) : Infinity;
      const width = Math.min(Math.max(containerWidth, contentWidth), cap);
      root.style.width = width > 0 ? `${width}px` : "";
    };
    const schedule = (): void => {
      if (raf) return;
      raf = requestAnimationFrame(measure);
    };
    const stop = effect(() => {
      // Re-measure when the query filters the list or items swap.
      query();
      currentItems();
      schedule();
    });
    window.addEventListener("resize", schedule);
    onCleanup(root, () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", schedule);
      stop();
    });
  }

  return root;
}

export interface CommandDialogProps extends CommandProps {
  open: import("ignajs").PropValue<boolean>;
  onOpenChange?: (open: boolean) => void;
}

/** CommandDialog — Command inside a Dialog; selecting an item closes it. */
export function CommandDialog(props: CommandDialogProps): Element {
  const { open, onOpenChange, onSelect, ...command } = props;
  return Dialog(
    {
      open,
      onOpenChange,
      showClose: false,
      class: "ig-command-dialog",
    },
    Command({
      ...command,
      onSelect: (value) => {
        onSelect?.(value);
        onOpenChange?.(false);
      },
    }),
  );
}
