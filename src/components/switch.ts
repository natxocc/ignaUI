import { h } from "ignajs";
import { readProp } from "../core/props.ts";
import type { PropValue } from "ignajs";
import { cn, mergeClass, sizeMod } from "../core/cn.ts";
import { createChecked } from "./_checked.ts";

export type SwitchSize = "sm" | "default" | "lg";

export interface SwitchProps {
  checked?: PropValue<boolean>;
  onCheckedChange?: (checked: boolean) => void;
  size?: PropValue<SwitchSize>;
  class?: PropValue<string>;
  disabled?: PropValue<boolean>;
  [key: string]: unknown;
}

/** Switch — self-styling toggle with role="switch". */
export function Switch(props: SwitchProps = {}): Element {
  const {
    checked,
    onCheckedChange,
    size,
    class: cls,
    disabled,
    ...rest
  } = props;
  const userClick = (props as any).onclick as ((e: MouseEvent) => void) | undefined;
  const { state, handleClick } = createChecked({ checked, onCheckedChange, disabled });

  return h(
    "button",
    {
      type: "button",
      role: "switch",
      ...rest,
      class: mergeClass(
        () => cn("ig-switch", sizeMod("ig-switch", readProp(size))),
        cls,
      ),
      disabled,
      "aria-checked": () => (state.read() ? "true" : "false"),
      onclick: (e: MouseEvent) => handleClick(e, userClick),
    },
    h("span", { class: "ig-switch-thumb", "aria-hidden": "true" }),
  );
}
