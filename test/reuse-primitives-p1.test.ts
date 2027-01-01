import "./dom-setup.ts";
import { describe, expect, test } from "bun:test";
import {
  enabledItems,
  firstEnabledIndex,
  flattenSections,
  keyOf,
  lastEnabledIndex,
  nextEnabledIndex,
} from "../src/core/collection.ts";
import { clampStep, stepBy, valueRatio } from "../src/core/numeric.ts";
import { createChecked } from "../src/components/_checked.ts";
import { createOptionList } from "../src/components/_option-list.ts";
import { renderNested } from "../src/components/_nested.ts";
import { bindPointerDrag } from "../src/primitives/pointer-drag.ts";

describe("core/numeric", () => {
  test("clamps, steps and calculates ratios", () => {
    expect(clampStep(23, 0, 100, 10)).toBe(20);
    expect(clampStep(96, 0, 100, 10)).toBe(100);
    expect(stepBy(50, 2, 0, 100, 10)).toBe(70);
    expect(stepBy(95, 1, 0, 100, 10)).toBe(100);
    expect(valueRatio(25, 0, 100)).toBe(0.25);
    expect(valueRatio(5, 10, 10)).toBe(0);
  });
});

describe("core/collection", () => {
  test("keys, flattens sections and finds enabled items", () => {
    const items = [
      { id: "a" },
      { id: "b", disabled: true },
      { disabled: false },
      { id: "d", disabled: true },
      { id: "e" },
    ];
    expect(keyOf(items[0]!, 0)).toBe("a");
    expect(keyOf(items[2]!, 2)).toBe("2");
    expect(flattenSections([{ id: "x" }], [{ items: [{ id: "s1" }] }, { items: [{ id: "s2" }] }])).toEqual([
      { id: "s1" },
      { id: "s2" },
    ]);
    expect(enabledItems(items).map((item) => item.id)).toEqual(["a", undefined, "e"]);
    expect(firstEnabledIndex(items)).toBe(0);
    expect(lastEnabledIndex(items)).toBe(4);
    expect(nextEnabledIndex(items, 0, 1)).toBe(2);
    expect(nextEnabledIndex(items, 2, 1)).toBe(4);
    expect(nextEnabledIndex(items, 4, 1)).toBe(0);
    expect(nextEnabledIndex(items, 0, -1)).toBe(4);
  });
});

describe("createChecked", () => {
  test("toggles uncontrolled state, emits changes and respects disabled", () => {
    const changes: boolean[] = [];
    const c = createChecked({ onCheckedChange: (v) => changes.push(v) });
    c.toggle();
    expect(c.isChecked()).toBe(true);
    expect(changes).toEqual([true]);
    const disabled = createChecked({ disabled: true });
    disabled.toggle();
    expect(disabled.isChecked()).toBe(false);
  });

  test("runs user click handlers before toggling even when disabled", () => {
    let clicks = 0;
    const disabled = createChecked({ disabled: true });
    disabled.handleClick(new MouseEvent("click"), () => clicks++);
    expect(clicks).toBe(1);
    expect(disabled.isChecked()).toBe(false);
  });
});

describe("createOptionList", () => {
  test("focuses the selected option, navigates skipping disabled and activates", () => {
    const chosen: string[] = [];
    const items = [
      { value: "a", label: "Alpha" },
      { value: "b", label: "Beta", disabled: true },
      { value: "c", label: "Gamma" },
    ];
    const list = createOptionList<(typeof items)[number]>({
      id: "test-list",
      items: () => items,
      valueOf: (item) => item.value,
      isDisabled: (item) => item.disabled === true,
      isSelected: (item) => item.value === "c",
      onChoose: (item) => chosen.push(item.value),
      renderContent: (item) => item.label,
      classes: { menu: "ig-select-menu", option: "ig-select-option" },
    });
    document.body.appendChild(list.menu);
    const dispose = list.bindKeyboard(() => {
      chosen.push("tab");
    });

    list.focusInitial(["c"]);
    expect((document.activeElement as HTMLElement).dataset.value).toBe("c");

    const key = (k: string) =>
      list.menu.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
    key("ArrowDown");
    expect((document.activeElement as HTMLElement).dataset.value).toBe("a");
    key("ArrowUp");
    expect((document.activeElement as HTMLElement).dataset.value).toBe("c");
    key("g");
    expect((document.activeElement as HTMLElement).dataset.value).toBe("c");
    key("Enter");
    expect(chosen).toEqual(["c"]);
    key("Tab");
    expect(chosen).toEqual(["c", "tab"]);

    dispose();
    list.menu.remove();
  });
});

describe("renderNested", () => {
  test("provides paths, depths, children and disclosure attrs", () => {
    const seen: string[] = [];
    let currentOpen = false;
    const root = renderNested({
      items: [
        { id: "a", children: [{ id: "b" }] },
        { id: "c" },
      ],
      childrenOf: (item) => item.children,
      renderItem: (item, ctx) => {
        seen.push(`${ctx.path}:${ctx.depth}:${ctx.isBranch}:${item.id}`);
        if (item.id === "a") {
          const expanded = ctx.expandedAttrs(() => currentOpen)["aria-expanded"];
          const panel = ctx.panelAttrs(() => currentOpen);
          expect(expanded()).toBe("false");
          expect(panel.inert()).toBe(true);
          currentOpen = true;
          expect(expanded()).toBe("true");
          expect(panel.inert()).toBe(false);
          ctx.renderChildren();
        }
        const el = document.createElement("div");
        el.dataset.id = item.id;
        return el;
      },
    });
    expect(root).toHaveLength(2);
    expect(seen).toEqual(["0:0:true:a", "0.0:1:false:b", "1:0:false:c"]);
  });
});

describe("bindPointerDrag", () => {
  test("tracks pointer down/move/up and respects moveOnDown", () => {
    const el = document.createElement("div");
    document.body.appendChild(el);
    el.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 100, height: 100 }) as DOMRect;
    const moves: number[] = [];
    let ended = 0;
    const dispose = bindPointerDrag(el, {
      moveOnDown: false,
      onMove: (e) => moves.push(e.clientX),
      onEnd: () => ended++,
    });
    el.dispatchEvent(new PointerEvent("pointerdown", { clientX: 10, bubbles: true }));
    window.dispatchEvent(new PointerEvent("pointermove", { clientX: 20 }));
    window.dispatchEvent(new PointerEvent("pointerup", { clientX: 20 }));
    expect(moves).toEqual([20]);
    expect(ended).toBe(1);
    dispose();
    el.remove();
  });
});
