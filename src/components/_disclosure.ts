import type { PropValue } from "ignajs";
import { useStateValue, type StateControls } from "../core/state.ts";
import { uid } from "../primitives/dom.ts";

export interface DisclosureOptions {
  /** Controlled open state; omit for uncontrolled usage. */
  open?: PropValue<boolean>;
  /** Initial open state when uncontrolled. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Base id for trigger/panel ARIA wiring. Generated when omitted. */
  id?: string;
  /** Panel id override (defaults to `${id}-content`). */
  contentId?: string;
}

export interface DisclosureControls {
  id: string;
  triggerId: string;
  contentId: string;
  state: StateControls<boolean>;
  isOpen: () => boolean;
  toggle: () => void;
  open: () => void;
  close: () => void;
  /** ARIA/state attributes for the disclosure trigger button. */
  triggerAttrs: Record<string, unknown>;
  /** ARIA/state attributes for the disclosure region/panel. */
  panelAttrs: Record<string, unknown>;
}

/**
 * Shared disclosure wiring: controlled/uncontrolled open state plus the
 * trigger/panel ARIA attributes (`aria-expanded`, `aria-controls`, region,
 * `inert`, `data-state`). Components keep their own DOM, skin and animation.
 */
export function createDisclosure(options: DisclosureOptions = {}): DisclosureControls {
  const base = options.id ?? uid("ig-disclosure");
  const triggerId = `${base}-trigger`;
  const contentId = options.contentId ?? `${base}-content`;
  const state = useStateValue<boolean>(options.open, options.defaultOpen ?? false, options.onOpenChange);
  const isOpen = state.read;

  return {
    id: base,
    triggerId,
    contentId,
    state,
    isOpen,
    toggle: () => state.write(!state.read()),
    open: () => state.write(true),
    close: () => state.write(false),
    triggerAttrs: {
      type: "button",
      id: triggerId,
      "aria-controls": contentId,
      "aria-expanded": () => (state.read() ? "true" : "false"),
      "data-state": () => (state.read() ? "open" : "closed"),
    },
    panelAttrs: {
      id: contentId,
      role: "region",
      "aria-labelledby": triggerId,
      "data-state": () => (state.read() ? "open" : "closed"),
      inert: () => !state.read(),
    },
  };
}
