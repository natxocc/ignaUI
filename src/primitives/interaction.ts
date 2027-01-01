const INTERACTIVE_SELECTOR =
  "button, a, input, select, textarea, [role='button']";

/**
 * True when the event target is an interactive descendant of `row` rather
 * than the row itself. Used to let nested buttons/links handle their clicks.
 */
export function isNestedInteractive(
  target: EventTarget | null,
  row: Element,
  selector = INTERACTIVE_SELECTOR,
): boolean {
  if (!(target instanceof Element)) return false;
  const hit = target.closest(selector);
  return hit != null && hit !== row && row.contains(hit);
}

/** True for non-primary or modifier-assisted clicks that should stay native. */
export function isModifiedClick(event: MouseEvent): boolean {
  return (
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  );
}
