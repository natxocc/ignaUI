import { h } from "ignajs";
import type { Child, PropValue } from "ignajs";
import { mergeClass } from "../core/cn.ts";
import { cva } from "../core/variants.ts";
import { isDisabledProp, readProp } from "../core/props.ts";
import { uid } from "../primitives/dom.ts";
import { createPopup } from "./_popup.ts";
import { createOptionList } from "./_option-list.ts";
import { createSelection } from "./_selection.ts";
import { Icon } from "./icon.ts";

export type SelectSize = "sm" | "default" | "lg";

export interface SelectItem {
  value: string;
  /** String label used for display and typeahead. */
  label: string;
  /** Optional leading visual (icon, color dot, …) rendered before the label. */
  icon?: Child;
  disabled?: boolean;
}

interface SelectSharedProps {
  items: PropValue<SelectItem[]>;
  placeholder?: string;
  disabled?: PropValue<boolean>;
  size?: PropValue<SelectSize>;
  /** Grow the dropdown to fit its longest option when wider than the trigger. */
  autosize?: boolean;
  class?: PropValue<string>;
  side?: "top" | "bottom";
  [key: string]: unknown;
}

export interface SelectSingleProps extends SelectSharedProps {
  multiple?: false;
  value?: PropValue<string | null>;
  onValueChange?: (value: string) => void;
}

export interface SelectMultipleProps extends SelectSharedProps {
  multiple: true;
  value?: PropValue<string[] | null>;
  onValueChange?: (value: string[]) => void;
}

export type SelectProps = SelectSingleProps | SelectMultipleProps;

const CHECK_SVG = (): Element =>
  Icon({ name: "check", size: 16, class: "ig-select-check" });

const CHEVRON_SVG = (): Element =>
  Icon({ name: "chevron-down", size: 16, class: "ig-select-chevron" });

const selectStyles = cva("ig-select-root", {
  variants: {
    size: {
      sm: "ig-select--sm",
      lg: "ig-select--lg",
    },
  },
});

/**
 * Select — accessible listbox popup with keyboard navigation (arrows,
 * Home/End, Enter/Space, typeahead). Positions itself with the popper
 * primitive and closes on outside click / Escape.
 */
export function Select(props: SelectProps): Element {
  const {
    items,
    value,
    onValueChange,
    multiple = false,
    placeholder,
    disabled,
    size,
    autosize = false,
    class: cls,
    side = "bottom",
    ...rest
  } = props;

  const { state, currentArray, isSelected, hasValue, toggle } = createSelection({
    value: value as any,
    multiple,
    onValueChange: onValueChange as
      | ((value: string | string[]) => void)
      | undefined,
  });
  const menuId = uid("ig-select");
  let popup!: ReturnType<typeof createPopup>;

  const getItems = (): SelectItem[] => readProp(items);
  const isDisabled = isDisabledProp(disabled);

  const label = (): string => {
    if (multiple) {
      const vals = currentArray();
      if (!vals.length) return placeholder ?? "";
      const labels = vals.map((v) => getItems().find((i) => i.value === v)?.label ?? v);
      return labels.join(", ");
    }
    return getItems().find((i) => i.value === state.read())?.label ?? placeholder ?? "";
  };

  const list = createOptionList<SelectItem>({
    id: menuId,
    items: getItems,
    valueOf: (item) => item.value,
    isDisabled: (item) => item.disabled === true,
    isSelected: (item) => isSelected(item.value),
    onChoose: (item) => {
      if (multiple) {
        toggle(item.value);
      } else {
        state.write(item.value);
        popup.setOpen(false);
      }
    },
    multiple,
    classes: {
      menu: "ig-select-menu ig-scroll-area",
      option: "ig-select-option",
    },
    renderContent: (item) => [
      item.icon != null ? h("span", { class: "ig-select-option-icon" }, item.icon) : null,
      h("span", { class: "ig-select-option-label" }, item.label),
      CHECK_SVG(),
    ],
  });
  const menu = list.menu;

  popup = createPopup({
    trigger: (api) =>
      h(
        "button",
        {
          type: "button",
          class: "ig-select-trigger",
          "aria-haspopup": "listbox",
          "aria-expanded": () => (api.open() ? "true" : "false"),
          "aria-controls": menuId,
          disabled,
          ...rest,
        },
        [
          h("span", {
            class: () =>
              !hasValue() ? "ig-select-value ig-select-placeholder" : "ig-select-value",
            "data-state": () => (!hasValue() ? "placeholder" : "value"),
          }, label),
          CHEVRON_SVG(),
        ],
      ) as HTMLButtonElement,
    content: menu,
    side: side === "top" ? "top" : "bottom",
    sideOffset: 4,
    matchWidth: !autosize,
    autosize,
    toggleOnClick: true,
    canOpen: () => !isDisabled(),
    onKeyDown: (e, api) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (!isDisabled()) api.setOpen(true);
      }
    },
    wrap: false,
    setup: () => {
      list.focusInitial(currentArray());
      return list.bindKeyboard(() => popup.setOpen(false));
    },
  });

  return h("div", { class: mergeClass(selectStyles({ size }), cls) }, popup.root) as Element;
}
