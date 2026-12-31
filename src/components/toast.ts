import { effect, h, signal, untrack } from "ignajs";
import { readProp } from "../core/props.ts";
import type { Child, PropValue } from "ignajs";
import { cn, mergeClass } from "../core/cn.ts";
import { prefersReducedMotion } from "../primitives/animation.ts";
import { t as tr } from "../lang/index.ts";

export type ToastVariant = "default" | "info" | "success" | "warning" | "error";

/**
 * Visual treatment of the colored variants. Only "outline" is offered: a
 * "soft" tint would look almost identical to the default Alert-like tinted
 * background, so it was dropped in favour of the default. Omitted = default.
 */
export type ToastStyle = "outline";

export interface ToastAction {
  label: Child;
  /** Runs before the toast is dismissed. */
  onClick?: () => void;
}

export interface ToastOptions {
  title?: Child;
  description?: Child;
  variant?: ToastVariant;
  /**
   * Background treatment: "outline" keeps the popover background and paints
   * a full-color border. Colored variants already get Alert's light tinted
   * background by default, so there is no "soft" variant.
   */
  style?: ToastStyle;
  /** Optional action button, e.g. Undo. */
  action?: ToastAction;
  /** Optional leading icon/content. */
  icon?: Child;
  /** Runs when the toast body is clicked (before dismiss). */
  onClick?: () => void;
  /** Auto-dismiss delay in ms. Default 4000. Ignored when persistent. */
  duration?: number;
  /** Keeps the toast visible until the user closes it. */
  persistent?: boolean;
  /** Hides the close (X) button. */
  hideClose?: boolean;
  class?: PropValue<string>;
  /** Overrides the Toaster position for this toast. */
  position?: ToasterPosition;
}

interface ToastRecord extends ToastOptions {
  id: number;
  /** Timestamp so the progress bar keeps its position across re-renders. */
  createdAt: number;
  /** Resolved auto-dismiss delay; 0 means persistent. */
  timeout: number;
  /** Playing the exit animation; removed from the list after a short delay. */
  leaving?: boolean;
}

const toasts = signal<ToastRecord[]>([]);
let nextId = 0;

/**
 * toast() — imperative API usable from anywhere.
 *
 *   toast({ title: "Guardado", variant: "success" })
 *   toast("Enlace copiado")
 */
export function toast(options: ToastOptions | string): number {
  const opts = typeof options === "string" ? { title: options } : options;
  const duration = opts.persistent ? 0 : (opts.duration ?? 4000);
  const id = ++nextId;
  const record: ToastRecord = {
    ...opts,
    id,
    createdAt: Date.now(),
    timeout: duration,
  };
  toasts([...toasts(), record]);

  if (duration > 0) setTimeout(() => dismissToast(id), duration);
  return id;
}

const REMOVE_DELAY = 240;

export function dismissToast(id: number): void {
  const list = toasts();
  const target = list.find((t) => t.id === id);
  if (!target || target.leaving) return;

  if (prefersReducedMotion()) {
    toasts(list.filter((t) => t.id !== id));
    return;
  }

  // Mark it as leaving so the renderer can play the shared exit animation,
  // then drop it once the animation is over.
  toasts(list.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
  setTimeout(() => {
    toasts(toasts().filter((t) => t.id !== id));
  }, REMOVE_DELAY);
}

export type ToasterPosition =
  | "top-left"
  | "top-center"
  | "top-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right";

export interface ToasterProps {
  position?: PropValue<ToasterPosition>;
  /** Default background style for toasts that don't set their own `style`. */
  style?: PropValue<ToastStyle>;
  class?: PropValue<string>;
}

function toastNode(t: ToastRecord, style?: ToastStyle): HTMLElement {
  const clickable = typeof t.onClick === "function";
  const body = h("div", {
    class: cn("ig-toast-body", clickable && "ig-toast-body--clickable"),
    onclick: clickable
      ? () => {
          t.onClick?.();
          dismissToast(t.id);
        }
      : undefined,
    onkeydown: clickable
      ? (e: KeyboardEvent) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            t.onClick?.();
            dismissToast(t.id);
          }
        }
      : undefined,
    role: clickable ? "button" : undefined,
    tabindex: clickable ? 0 : undefined,
  }, [
    t.title ? h("div", { class: "ig-toast-title" }, t.title) : null,
    t.description ? h("div", { class: "ig-toast-description" }, t.description) : null,
  ]);

  return h(
    "div",
    {
      class: mergeClass(
        cn(
          "ig-toast",
          t.variant && t.variant !== "default" ? `ig-toast--${t.variant}` : undefined,
          style ? `ig-toast--${style}` : undefined,
          clickable && "ig-toast--clickable",
        ),
        t.class,
      ),
      role: "status",
      "data-toast-id": String(t.id),
    },
    [
      t.icon ? h("div", { class: "ig-toast-icon", "aria-hidden": "true" }, t.icon) : null,
      body,
      t.action
        ? h(
            "button",
            {
              type: "button",
              class: "ig-toast-action",
              onclick: (e: MouseEvent) => {
                e.stopPropagation();
                t.action?.onClick?.();
                dismissToast(t.id);
              },
            },
            t.action.label,
          )
        : null,
      t.hideClose
        ? null
        : h(
            "button",
            {
              type: "button",
              class: "ig-toast-close",
              "aria-label": tr("closeNotification"),
              onclick: (e: MouseEvent) => {
                e.stopPropagation();
                dismissToast(t.id);
              },
            },
            "×",
          ),
      t.timeout > 0
        ? h(
            "div",
            { class: "ig-toast-progress", "aria-hidden": "true" },
            h("span", {
              class: "ig-toast-progress-bar",
              style: `--ig-toast-duration:${t.timeout}ms;--ig-toast-delay:${-Math.max(0, Date.now() - t.createdAt)}ms`,
            }),
          )
        : null,
    ],
  ) as HTMLElement;
}

/**
 * Toaster — mount once; renders active toasts in a vertical stack.
 * Toast nodes are reused between updates so adding/removing one never
 * restarts the animations of the others.
 */
export function Toaster(props: ToasterProps = {}): Element {
  const { position, style, class: cls } = props;
  const resolved = (): ToasterPosition => readProp(position, "bottom-right");
  const resolvedStyle = (): ToastStyle | undefined => readProp(style);
  const nodes = new Map<number, HTMLElement>();
  const containers = new Map<ToasterPosition, HTMLElement>();

  const host = h("div", { class: "ig-toaster-host" }) as HTMLElement;

  const containerFor = (pos: ToasterPosition): HTMLElement => {
    let el = containers.get(pos);
    if (!el) {
      el = h("div", {
        class: mergeClass(cn("ig-toaster", `ig-toaster--${pos}`), cls),
        "aria-live": "polite",
        "aria-atomic": "false",
      }) as HTMLElement;
      containers.set(pos, el);
      host.appendChild(el);
    }
    return el;
  };

  effect(() => {
    const list = toasts();
    const defaultStyle = resolvedStyle();
    const defaultPos = resolved();
    const ids = new Set(list.map((t) => t.id));

    for (const [id, node] of [...nodes]) {
      if (!ids.has(id)) {
        node.remove();
        nodes.delete(id);
      }
    }

    for (const t of list) {
      const pos = t.position ?? defaultPos;
      const target = containerFor(pos);
      const effectiveStyle = t.style ?? defaultStyle;
      let node = nodes.get(t.id);
      if (!node) {
        node = toastNode(t, effectiveStyle);
        nodes.set(t.id, node);
        target.appendChild(node);
      } else if (node.parentElement !== target) {
        target.appendChild(node);
      }
      node.classList.toggle("ig-toast--outline", effectiveStyle === "outline");
      node.classList.toggle("ig-anim", !!t.leaving);
      node.classList.toggle("ig-anim-out", !!t.leaving);
    }

    for (const [pos, el] of [...containers]) {
      if (!el.childElementCount && pos !== defaultPos) {
        el.remove();
        containers.delete(pos);
      }
    }
  });

  // Ensure default container exists for aria/live region stability.
  untrack(() => containerFor(resolved()));
  return host;
}
