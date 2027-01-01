import { h } from "ignajs";
import type { Child, PropValue } from "ignajs";
import { mergeClass } from "../core/cn.ts";
import { flattenChildren } from "../core/args.ts";
import { Icon } from "./icon.ts";
import { uid } from "../primitives/dom.ts";
import { createDisclosure } from "./_disclosure.ts";

export interface CollapsibleProps {
  open?: PropValue<boolean>;
  onOpenChange?: (open: boolean) => void;
  trigger?: Child;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Collapsible — disclosure region built from a trigger and a panel. */
export function Collapsible(props: CollapsibleProps, ...kids: Child[]): Element {
  const { open, onOpenChange, trigger, class: cls, ...rest } = props;
  const disclosure = createDisclosure({
    open,
    onOpenChange,
    id: uid("ig-collapsible"),
  });
  const { state, triggerAttrs, panelAttrs } = disclosure;

  return h(
    "div",
    {
      ...rest,
      class: mergeClass("ig-collapsible", cls),
      "data-state": () => (state.read() ? "open" : "closed"),
    },
    [
      h("div", { class: "ig-collapsible-trigger-slot" }, [
        h(
          "button",
          {
            ...triggerAttrs,
            class: "ig-collapsible-trigger",
            onclick: disclosure.toggle,
          },
          [
            h("span", {}, trigger),
            Icon({ name: "chevron-down", size: 16, class: "ig-collapsible-chevron" }),
          ],
        ),
      ]),
      h(
        "div",
        {
          ...panelAttrs,
          class: "ig-collapsible-content",
        },
        h("div", { class: "ig-collapsible-inner" }, flattenChildren(kids)),
      ),
    ],
  );
}
