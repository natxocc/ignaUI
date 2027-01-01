import { h } from "ignajs";
import type { Child, PropValue } from "ignajs";
import { mergeClass } from "../core/cn.ts";
import { cva } from "../core/variants.ts";
import { createExpandedSet } from "../core/expanded.ts";
import { Icon } from "./icon.ts";
import { createDisclosure } from "./_disclosure.ts";

const accordionStyles = cva("ig-accordion", {
  variants: {
    size: {
      sm: "ig-accordion--sm",
      lg: "ig-accordion--lg",
    },
  },
});

export type AccordionSize = "sm" | "default" | "lg";

export interface AccordionItem {
  value: string;
  title: Child;
  content: Child;
  disabled?: boolean;
}

interface AccordionSharedProps {
  items: AccordionItem[];
  collapsible?: boolean;
  size?: PropValue<AccordionSize>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

export interface AccordionSingleProps extends AccordionSharedProps {
  multiple?: false;
  value?: PropValue<string | null>;
  onValueChange?: (value: string | null) => void;
}

export interface AccordionMultipleProps extends AccordionSharedProps {
  multiple: true;
  value?: PropValue<string[]>;
  onValueChange?: (value: string[]) => void;
}

export type AccordionProps = AccordionSingleProps | AccordionMultipleProps;

const CHEVRON = (): Element =>
  Icon({ name: "chevron-down", size: 16, class: "ig-accordion-chevron" });

/** Accordion — single or multiple expandable sections. */
export function Accordion(props: AccordionProps): Element {
  const {
    items,
    multiple = false,
    collapsible = true,
    size,
    value,
    onValueChange,
    class: cls,
    ...rest
  } = props;
  const expanded = multiple
    ? createExpandedSet({
        multiple: true,
        value: value as PropValue<string[]> | undefined,
        onChange: onValueChange as ((keys: string[]) => void) | undefined,
      })
    : createExpandedSet({
        multiple: false,
        collapsible,
        value: value as PropValue<string | null> | undefined,
        onChange: onValueChange as ((key: string | null) => void) | undefined,
      });
  const { isOpen, toggle, setOpen } = expanded;

  return h(
    "div",
    { ...rest, class: mergeClass(accordionStyles({ size }), cls) },
    items.map((item, i) => {
      const id = `ig-accordion-${i}`;
      const disclosure = createDisclosure({
        id,
        contentId: `${id}-panel`,
        open: () => isOpen(item.value),
        onOpenChange: (next) => setOpen(item.value, next),
      });
      return h("div", { class: "ig-accordion-item", "data-state": () => (isOpen(item.value) ? "open" : "closed") }, [
        h(
          "button",
          {
            ...disclosure.triggerAttrs,
            class: "ig-accordion-trigger",
            disabled: item.disabled,
            onclick: () => {
              if (!item.disabled) toggle(item.value);
            },
          },
          [h("span", {}, item.title), CHEVRON()],
        ),
        h(
          "div",
          {
            ...disclosure.panelAttrs,
            class: "ig-accordion-panel",
          },
          h(
            "div",
            { class: "ig-accordion-body" },
            h("div", { class: "ig-accordion-inner" }, item.content),
          ),
        ),
      ]);
    }),
  );
}
