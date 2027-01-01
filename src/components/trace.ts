import { h } from "ignajs";
import { readProp } from "../core/props.ts";
import type { Child, PropValue } from "ignajs";
import { mergeClass } from "../core/cn.ts";
import { isChildArg, flattenChildren } from "../core/args.ts";
import { uid } from "../primitives/dom.ts";
import { Icon } from "./icon.ts";
import { createDisclosure } from "./_disclosure.ts";

export type TraceStatus = "running" | "error" | "pending";

export interface TraceItem {
  icon?: Child;
  title: Child;
  description?: Child;
  status?: PropValue<TraceStatus>;
}

export interface TraceProps {
  /** Rows rendered by the trace list. */
  items?: TraceItem[];
  class?: PropValue<string>;
  [key: string]: unknown;
}

interface TraceLineProps {
  /** The state of the work the line reports. */
  status?: PropValue<TraceStatus>;
  /** Decorative icon shown before the title. */
  icon?: Child;
  /** Primary line text; truncates when it overflows. */
  title?: Child;
  /** Secondary text after the title (counts, durations…). */
  description?: Child;
  class?: PropValue<string>;
  [key: string]: unknown;
}

export interface TraceCollapsibleProps {
  open?: PropValue<boolean>;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  icon?: Child;
  title?: Child;
  description?: Child;
  status?: PropValue<TraceStatus>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const statusOf = (
  status: PropValue<TraceStatus> | undefined,
): (() => string | undefined) => () => {
  if (status === undefined) return undefined;
  return readProp(status);
};

const CHEVRON = (): Element =>
  Icon({ name: "chevron-right", size: 14, class: "ig-trace-chevron" });

const traceIcon = (icon: Child): Element =>
  h(
    "span",
    { class: "ig-trace-icon", "aria-hidden": "true" },
    icon,
  );

const traceTitle = (content: Child): Element =>
  h("span", { class: "ig-trace-title" }, content);

const traceDescription = (content: Child): Element =>
  h("span", { class: "ig-trace-description" }, content);

/**
 * Trace — list of step rows. Use it for reasoning, tool calls, sources and
 * plans; each row shares the same shape (icon, title, description, status).
 */
export function Trace(props: TraceProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as TraceProps; }
  const { items, class: cls, ...rest } = props as TraceProps;
  const body = flattenChildren(children);
  const rows = (items ?? []).map((item) =>
    TraceLine({
      icon: item.icon,
      title: item.title,
      description: item.description,
      status: item.status,
    }),
  );
  return h(
    "div",
    { ...rest, class: mergeClass("ig-trace", cls) },
    [...rows, ...body],
  );
}

/** Internal row renderer: icon, title, optional description and status. */
function TraceLine(props: TraceLineProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as TraceLineProps; }
  const {
    status,
    icon,
    title,
    description,
    class: cls,
    ...rest
  } = props as TraceLineProps;
  const body = flattenChildren(children);
  const titleContent =
    title != null
      ? title
      : body.length === 0
        ? null
        : body.length === 1
          ? body[0]
          : body;

  return h(
    "span",
    {
      ...rest,
      class: mergeClass("ig-trace-line", cls),
      "data-status": statusOf(status),
    },
    [
      icon != null && icon !== false ? traceIcon(icon) : null,
      titleContent != null && titleContent !== false
        ? traceTitle(titleContent)
        : null,
      description != null && description !== false
        ? traceDescription(description)
        : null,
    ],
  );
}

/** TraceCollapsible — a row that expands detail content. */
export function TraceCollapsible(props: TraceCollapsibleProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as TraceCollapsibleProps; }
  const {
    open,
    defaultOpen = false,
    onOpenChange,
    icon,
    title,
    description,
    status,
    class: cls,
    ...rest
  } = props as TraceCollapsibleProps;
  const disclosure = createDisclosure({
    open,
    defaultOpen,
    onOpenChange,
    id: uid("ig-trace"),
  });
  const { state, triggerAttrs, panelAttrs } = disclosure;
  const detail = flattenChildren(children);

  const trigger = h(
    "button",
    {
      ...triggerAttrs,
      class: "ig-trace-collapsible-trigger",
      onclick: disclosure.toggle,
    },
    [TraceLine({ icon, title, description, status }), CHEVRON()],
  ) as HTMLButtonElement;

  const content = h(
    "div",
    {
      ...panelAttrs,
      class: "ig-trace-collapsible-content",
    },
    h(
      "div",
      { class: "ig-trace-collapsible-inner" },
      h("div", { class: "ig-trace-collapsible-box" }, detail),
    ),
  ) as HTMLElement;

  return h(
    "div",
    {
      ...rest,
      class: mergeClass("ig-trace-collapsible", cls),
      "data-state": () => (state.read() ? "open" : "closed"),
    },
    [trigger, content],
  );
}
