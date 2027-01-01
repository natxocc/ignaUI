export interface Identified {
  id?: string;
}

export interface SectionLike<T> {
  items?: T[];
}

type DisabledPredicate<T> = (item: T, index: number) => boolean;

const defaultDisabled = <T>(item: T): boolean =>
  Boolean((item as { disabled?: boolean } | null | undefined)?.disabled);

/** Stable key for an item: explicit id, falling back to its index. */
export function keyOf(item: Identified, index: number): string {
  return item.id ?? String(index);
}

/** Flattens grouped sections into a single item array, preserving order. */
export function flattenSections<T>(
  items: T[],
  sections: readonly SectionLike<T>[] | null | undefined,
): T[] {
  if (!sections) return items;
  return sections.flatMap((section) => section.items ?? []);
}

/** Items that are not disabled (by `disabled` field or custom predicate). */
export function enabledItems<T>(
  items: readonly T[],
  isDisabled: DisabledPredicate<T> = defaultDisabled,
): T[] {
  return items.filter((item, index) => !isDisabled(item, index));
}

/** Index of the first enabled item, or -1. */
export function firstEnabledIndex<T>(
  items: readonly T[],
  isDisabled: DisabledPredicate<T> = defaultDisabled,
): number {
  for (let i = 0; i < items.length; i++) {
    if (!isDisabled(items[i]!, i)) return i;
  }
  return -1;
}

/** Index of the last enabled item, or -1. */
export function lastEnabledIndex<T>(
  items: readonly T[],
  isDisabled: DisabledPredicate<T> = defaultDisabled,
): number {
  for (let i = items.length - 1; i >= 0; i--) {
    if (!isDisabled(items[i]!, i)) return i;
  }
  return -1;
}

/** First enabled item, or undefined. */
export function firstEnabled<T>(
  items: readonly T[],
  isDisabled: DisabledPredicate<T> = defaultDisabled,
): T | undefined {
  const index = firstEnabledIndex(items, isDisabled);
  return index >= 0 ? items[index] : undefined;
}

/**
 * Next enabled index moving by `direction`, wrapping around. Returns -1 when
 * no item is enabled.
 */
export function nextEnabledIndex<T>(
  items: readonly T[],
  from: number,
  direction: 1 | -1,
  isDisabled: DisabledPredicate<T> = defaultDisabled,
): number {
  const length = items.length;
  if (length === 0) return -1;
  let index = from < 0 || from >= length
    ? (direction > 0 ? -1 : length)
    : from;
  for (let step = 0; step < length; step++) {
    index = (index + direction + length) % length;
    if (!isDisabled(items[index]!, index)) return index;
  }
  return -1;
}
