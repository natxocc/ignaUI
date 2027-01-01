import { h, signal } from "ignajs";
import { isDisabledProp } from "../core/props.ts";
import type { PropValue } from "ignajs";
import { mergeClass } from "../core/cn.ts";
import { clamp } from "../core/math.ts";
import { clampStep, stepBy, valueRatio } from "../core/numeric.ts";
import { bindPointerDrag } from "../primitives/pointer-drag.ts";
import { onCleanup } from "../primitives/dom.ts";
import { t } from "../lang/index.ts";
import { useStateValue } from "../core/state.ts";

export interface KnobProps {
  value?: PropValue<number>;
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  size?: number;
  disabled?: PropValue<boolean>;
  label?: string;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Knob — rotary value control. */
export function Knob(props: KnobProps): Element {
  const {
    value,
    onValueChange,
    min = 0,
    max = 100,
    step = 1,
    size = 72,
    disabled,
    label,
    class: cls,
    ...rest
  } = props;

  const state = useStateValue<number>(value, min, onValueChange);
  const isDisabled = isDisabledProp(disabled);
  const dragging = signal(false);

  const cur = () => clamp(Number(state.read() ?? min), min, max);
  const pct = () => valueRatio(cur(), min, max);

  const setFromPointer = (e: PointerEvent, rect: DOMRect) => {
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const a = Math.atan2(e.clientY - cy, e.clientX - cx) * 180 / Math.PI; // -180..180, 0 right
    // map angle where -135 is min, +135 is max
    let deg = a + 90; // make top = 0
    if (deg > 180) deg -= 360;
    deg = clamp(deg, -135, 135);
    const p = (deg + 135) / 270;
    state.write(clampStep(min + p * (max - min), min, max, step));
  };

  const radius = 28;
  const circ = 2 * Math.PI * radius;
  const arc = circ * 0.75; // 270 degrees
  const dashOffset = () => arc * (1 - pct());

  const control = h("div", {
    class: () => "ig-knob-control" + (dragging() ? " is-dragging" : ""),
    style: `width:${size}px;height:${size}px;`,
    role: "slider",
    tabindex: () => (isDisabled()) ? "-1" : "0",
    "aria-label": () => label ?? t("ig.knob")(),
    "aria-valuemin": String(min),
    "aria-valuemax": String(max),
    "aria-valuenow": () => String(cur()),
    "aria-disabled": () => (isDisabled()) ? "true" : undefined,
    onkeydown: (e: KeyboardEvent) => {
      if (isDisabled()) return;
      let next = cur();
      if (e.key === "ArrowRight" || e.key === "ArrowUp") next = stepBy(next, 1, min, max, step);
      else if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = stepBy(next, -1, min, max, step);
      else if (e.key === "Home") next = min;
      else if (e.key === "End") next = max;
      else return;
      e.preventDefault();
      state.write(next);
    },
  }, [
    h("svg", { viewBox: "0 0 64 64", width: String(size), height: String(size), class: "ig-knob-svg", "aria-hidden": "true" }, [
      h("circle", { cx: "32", cy: "32", r: String(radius), class: "ig-knob-track", "stroke-dasharray": `${arc} ${circ}` }),
      h("circle", { cx: "32", cy: "32", r: String(radius), class: "ig-knob-fill", "stroke-dasharray": `${arc} ${circ}`, "stroke-dashoffset": dashOffset }),
      h("circle", { cx: "32", cy: "32", r: "20", class: "ig-knob-face" }),
    ]),
    h("span", { class: "ig-knob-value" }, () => String(cur())),
  ]) as HTMLElement;

  const disposeDrag = bindPointerDrag(control, {
    canStart: () => !isDisabled(),
    onStart: () => dragging(true),
    onMove: (e, rect) => setFromPointer(e, rect),
    onEnd: () => dragging(false),
  });

  const root = h("div", { ...rest, class: mergeClass("ig-knob", cls) }, [
    control,
    label ? h("span", { class: "ig-knob-label" }, label) : null,
  ]) as HTMLElement;

  onCleanup(root, disposeDrag);
  return root;
}
