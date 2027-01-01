import type { PropValue } from "ignajs";
import type { Align, Side } from "../primitives/popper.ts";
import { createPopup, type PopupApi, type PopupHandle } from "./_popup.ts";
import { Menu, type MenuEntry, type MenuSize } from "./menu.ts";

export interface MenuPopupOptions {
  /** Trigger element or builder receiving the popup API. */
  trigger: Element | ((api: PopupApi) => Element);
  items: PropValue<MenuEntry[]>;
  size?: PropValue<MenuSize>;
  /** Class applied to the Menu panel. */
  class?: PropValue<string>;
  side?: Side;
  align?: Align;
  sideOffset?: number;
  autosize?: boolean;
  matchWidth?: boolean;
  anchor?: HTMLElement | (() => HTMLElement);
  /** Viewport coordinates for context menus. */
  point?: () => { x: number; y: number };
  /** Toggle the menu on trigger click. Default true. */
  toggleOnClick?: boolean;
  /** Wrap the trigger in `span.ig-popup-root`. Default true. */
  wrap?: boolean;
  onKeyDown?: (e: KeyboardEvent, api: PopupApi) => void;
}

/**
 * Shared Menu + floating popup wiring for DropdownMenu, ContextMenu and
 * SplitButton: framed menu panel, focus on open and close on selection.
 */
export function createMenuPopup(options: MenuPopupOptions): PopupHandle {
  let popup!: PopupHandle;

  const menu = Menu({
    items: options.items,
    class: options.class,
    framed: true,
    size: options.size,
    onSelect: () => popup.setOpen(false),
  }) as HTMLElement;

  popup = createPopup({
    trigger: options.trigger,
    content: menu,
    side: options.side,
    align: options.align,
    sideOffset: options.sideOffset,
    anchor: options.anchor,
    point: options.point,
    matchWidth: options.matchWidth,
    autosize: options.autosize,
    focusOnOpen: true,
    toggleOnClick: options.toggleOnClick ?? true,
    wrap: options.wrap,
    onKeyDown: options.onKeyDown,
  });

  return popup;
}
