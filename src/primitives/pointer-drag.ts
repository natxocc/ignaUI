export interface PointerDragOptions {
  /** Called on pointerdown and on every pointermove while dragging. */
  onMove: (event: PointerEvent, rect: DOMRect, el: HTMLElement) => void;
  /** Called before the first move. */
  onStart?: (event: PointerEvent, el: HTMLElement) => void;
  /** Called when the drag ends or is cancelled. */
  onEnd?: (event?: PointerEvent) => void;
  /** Gate pointerdown (e.g. disabled controls). */
  canStart?: () => boolean;
  /** Call `preventDefault()` on pointerdown. Default true. */
  preventDefault?: boolean;
  /** Call `onMove` immediately on pointerdown. Default true. */
  moveOnDown?: boolean;
}

/**
 * Binds a pointer press + window-level move/up sequence to an element.
 * Returns a disposer that removes the listener and any active drag listeners.
 */
export function bindPointerDrag(
  el: HTMLElement,
  options: PointerDragOptions,
): () => void {
  let stopActive: (() => void) | null = null;

  const onPointerDown = (event: PointerEvent): void => {
    if (options.canStart && !options.canStart()) return;
    if (options.preventDefault !== false) event.preventDefault();

    stopActive?.();
    options.onStart?.(event, el);
    if (options.moveOnDown !== false) {
      options.onMove(event, el.getBoundingClientRect(), el);
    }

    const move = (ev: PointerEvent): void => {
      options.onMove(ev, el.getBoundingClientRect(), el);
    };
    const end = (ev: PointerEvent): void => {
      stopActive?.();
      options.onEnd?.(ev);
    };
    stopActive = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      stopActive = null;
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  el.addEventListener("pointerdown", onPointerDown);
  return () => {
    el.removeEventListener("pointerdown", onPointerDown);
    stopActive?.();
  };
}
