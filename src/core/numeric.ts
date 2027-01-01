import { clamp } from "./math.ts";

/** Steps and clamps a value on a zero-based grid (matches native range inputs). */
export function clampStep(
  value: number,
  min: number,
  max: number,
  step = 1,
): number {
  const snapped = step > 0 ? Math.round(value / step) * step : value;
  return clamp(snapped, min, max);
}

/** Moves a value by `delta * step` and clamps it to [min, max]. */
export function stepBy(
  value: number,
  delta: number,
  min: number,
  max: number,
  step = 1,
): number {
  return clamp(value + delta * step, min, max);
}

/** Converts a value in [min, max] to a 0..1 ratio. */
export function valueRatio(value: number, min: number, max: number): number {
  if (max === min) return 0;
  return clamp((value - min) / (max - min), 0, 1);
}
