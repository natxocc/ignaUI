import { h, untrack } from "ignajs";
import { readProp } from "../core/props.ts";
import { onCleanup } from "../primitives/dom.ts";
import { Icon } from "./icon.ts";
import type { Child, PropValue } from "ignajs";
import { mergeClass, cn, sizeMod } from "../core/cn.ts";
import { createExpandedSet } from "../core/expanded.ts";
import { createRoving } from "../primitives/roving.ts";
import { renderNested, type NestedItemContext } from "./_nested.ts";

export interface MenuItem {
  label?: Child;
  onSelect?: () => void;
  shortcut?: string;
  disabled?: boolean;
  /** Renders a check beside the label (checkbox/radio style items). */
  checked?: boolean;
  /** Render as a separator instead of an item. */
  separator?: boolean;
  /**
   * Nested items. An item with children is a header: clicking it only
   * expands/collapses the subtree (its own onSelect never runs).
   */
  children?: MenuEntry[];
  /** Start with this header expanded. */
  defaultExpanded?: boolean;
}

/** `"-"` is shorthand for a separator entry. */
export type MenuEntry = MenuItem | "-";

export type MenuSize = "sm" | "default" | "lg";

export interface MenuProps {
  items: PropValue<MenuEntry[]>;
  /** Called after a leaf item's own onSelect. Headers never trigger it. */
  onSelect?: (item: MenuItem) => void;
  /**
   * Add the floating menu frame (border, shadow, background). Default
   * `false`: Menu is headless, usable inside a drawer/panel.
   */
  framed?: PropValue<boolean>;
  size?: PropValue<MenuSize>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const CHECK = (): Element =>
  Icon({ name: "check", size: 14, class: "ig-menu-check-icon" });

const CHEVRON = (): Element =>
  Icon({ name: "chevron-down", size: 16, class: "ig-menu-chevron" });

interface RenderCtx {
  select: (item: MenuItem) => void;
  toggle: (path: string) => void;
  isOpen: (path: string) => boolean;
}

function collectExpanded(entries: MenuEntry[], prefix = ""): string[] {
  const out: string[] = [];
  entries.forEach((entry, i) => {
    if (entry === "-" || !entry.children?.length) return;
    const path = prefix ? `${prefix}.${i}` : String(i);
    if (entry.defaultExpanded) out.push(path);
    out.push(...collectExpanded(entry.children, path));
  });
  return out;
}

function rowContents(entry: MenuItem, trailing: Child): Child[] {
  return [
    entry.checked !== undefined
      ? h("span", { class: "ig-menu-check" }, entry.checked ? CHECK() : null)
      : null,
    h("span", { class: "ig-menu-label" }, entry.label ?? ""),
    entry.shortcut
      ? h("span", { class: "ig-menu-shortcut" }, entry.shortcut)
      : null,
    trailing,
  ];
}

function renderEntry(
  entry: MenuEntry,
  ctx: RenderCtx,
  node: NestedItemContext<MenuEntry>,
): Element {
  if (entry === "-" || entry.separator) {
    return h("div", { class: "ig-menu-separator", role: "separator" });
  }
  const disabled = entry.disabled === true;
  const common = {
    tabindex: "-1",
    "data-menu-item": "",
    "data-disabled": disabled ? "" : undefined,
    "aria-disabled": disabled ? "true" : undefined,
  };

  // Header: items with children only expand/collapse, never select.
  if (node.isBranch) {
    const isOpen = (): boolean => ctx.isOpen(node.path);
    const stateAttrs = node.panelAttrs(isOpen);
    return h(
      "div",
      {
        class: "ig-menu-group",
        "data-state": stateAttrs["data-state"],
      },
      [
        h(
          "div",
          {
            ...common,
            ...node.expandedAttrs(isOpen),
            role: "menuitem",
            class: "ig-menu-item ig-menu-header",
            "aria-haspopup": "true",
            onclick: () => {
              if (!disabled) ctx.toggle(node.path);
            },
          },
          rowContents(entry, CHEVRON()),
        ),
        h(
          "div",
          {
            ...stateAttrs,
            class: "ig-menu-panel",
          },
          h(
            "div",
            { class: "ig-menu-panel-inner" },
            node.renderChildren(),
          ),
        ),
      ],
    );
  }

  return h(
    "div",
    {
      ...common,
      role: "menuitem",
      class: "ig-menu-item",
      onclick: () => {
        if (!disabled) ctx.select(entry);
      },
    },
    rowContents(entry, null),
  );
}

/**
 * Menu — static, reusable list of menu items (also the panel rendered by
 * DropdownMenu and ContextMenu). Items with `children` are headers that
 * only expand/collapse, at any depth.
 *
 *   Menu({ items: [
 *     { label: "File", children: [{ label: "New" }, { label: "Open" }] },
 *     { label: "Quit", shortcut: "⌘Q", onSelect: quit },
 *   ] })
 */
export function Menu(props: MenuProps): Element {
  const { items, onSelect, framed, size, class: cls, ...rest } = props;
  const getItems = (): MenuEntry[] =>
    readProp(items);
  // Seed only: reading items here must not subscribe the caller's effect to
  // signals (e.g. DataTable's context target) that change when the menu opens.
  const expanded = createExpandedSet({
    seed: untrack(() => collectExpanded(getItems())),
  });

  const ctx: RenderCtx = {
    select: (item) => {
      item.onSelect?.();
      onSelect?.(item);
    },
    toggle: (path) => expanded.toggle(path),
    isOpen: (path) => expanded.isOpen(path),
  };

  const base = () => {
    const s = readProp(size);
    return cn(
      "ig-menu",
      framed ? "ig-menu--panel" : undefined,
      sizeMod("ig-menu", s),
    );
  };
  const root = h(
    "div",
    {
      ...rest,
      class: mergeClass(base, cls),
      role: "menu",
      tabindex: "-1",
    },
    () =>
      renderNested({
        items: getItems(),
        childrenOf: (entry) => (entry === "-" ? undefined : entry.children),
        renderItem: (entry, node) => renderEntry(entry, ctx, node),
      }),
  ) as HTMLElement;

  const disposeKeys = attachMenuKeyboard(root);
  onCleanup(root,
    disposeKeys,
  );

  return root;
}

/** Arrow/Home/End/Enter navigation for menu-like popups. */
export function attachMenuKeyboard(menu: HTMLElement): () => void {
  const items = (): HTMLElement[] =>
    Array.from(
      menu.querySelectorAll<HTMLElement>(
        "[data-menu-item]:not([data-disabled])",
      ),
    ).filter((el) => !el.closest('.ig-menu-panel[data-state="closed"]'));

  const roving = createRoving({
    items,
    orientation: "vertical",
  });

  const onKeyDown = (e: KeyboardEvent): void => {
    if (roving.onKeyDown(e)) return;

    const list = items();
    const idx = list.indexOf(document.activeElement as HTMLElement);
    const current = idx >= 0 ? list[idx] : undefined;

    switch (e.key) {
      case "ArrowRight":
        if (current?.getAttribute("aria-expanded") === "false") {
          e.preventDefault();
          current.click();
        }
        break;
      case "ArrowLeft":
        if (current?.getAttribute("aria-expanded") === "true") {
          e.preventDefault();
          current.click();
        }
        break;
      case "Enter":
      case " ":
        if (current) {
          e.preventDefault();
          current.click();
        }
        break;
    }
  };

  menu.addEventListener("keydown", onKeyDown);
  return () => menu.removeEventListener("keydown", onKeyDown);
}
