import type { PropValue } from "ignajs";
import { isDisabledProp } from "../core/props.ts";
import { useStateValue, type StateControls } from "../core/state.ts";

export interface CheckedOptions {
  /** Controlled checked state (getter) or seed (plain value). */
  checked?: PropValue<boolean>;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: PropValue<boolean>;
  /** Initial checked state when uncontrolled. Default false. */
  initial?: boolean;
}

export interface CheckedControls {
  state: StateControls<boolean>;
  isChecked: () => boolean;
  isDisabled: () => boolean;
  /** Toggles unless disabled. */
  toggle: () => void;
  /**
   * Click handler shared by button-based controls: runs the caller's handler
   * first, then toggles unless disabled.
   */
  handleClick: (event: MouseEvent, userClick?: (event: MouseEvent) => void) => void;
}

/** Shared checked/disabled state for Toggle, Switch and Checkbox. */
export function createChecked(options: CheckedOptions = {}): CheckedControls {
  const state = useStateValue(options.checked, options.initial ?? false, options.onCheckedChange);
  const isDisabled = isDisabledProp(options.disabled);
  const toggle = (): void => {
    if (isDisabled()) return;
    state.write(!state.read());
  };
  return {
    state,
    isChecked: state.read,
    isDisabled,
    toggle,
    handleClick: (event, userClick) => {
      userClick?.(event);
      toggle();
    },
  };
}
