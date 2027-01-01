import "./dom-setup.ts";
import { describe, expect, test } from "bun:test";
import { signal } from "ignajs";
import { createExpandedSet } from "../src/core/expanded.ts";
import {
  findTreeNode,
  findTreePath,
  flattenTree,
  isDescendantId,
  moveTreeItem,
} from "../src/core/tree.ts";
import { createDisclosure } from "../src/components/_disclosure.ts";
import { createRoving } from "../src/primitives/roving.ts";

describe("createExpandedSet", () => {
  test("multiple mode toggles keys and emits the updated array", () => {
    const changes: string[][] = [];
    const expanded = createExpandedSet({
      seed: ["a"],
      onChange: (keys) => changes.push(keys),
    });
    expect(expanded.isOpen("a")).toBe(true);
    expect(expanded.isOpen("b")).toBe(false);
    expanded.toggle("b");
    expanded.open("c");
    expanded.close("a");
    expect(expanded.openKeys()).toEqual(["b", "c"]);
    expect(changes).toEqual([["a", "b"], ["a", "b", "c"], ["b", "c"]]);
  });

  test("single mode replaces the open key and respects collapsible", () => {
    const value = signal<string | null>("a");
    const expanded = createExpandedSet({
      multiple: false,
      collapsible: false,
      value: () => value(),
      onChange: (key) => value(key),
    });
    expanded.toggle("b");
    expect(value()).toBe("b");
    expanded.toggle("b");
    expect(value()).toBe("b");
    expanded.close("b");
    expect(value()).toBeNull();
  });
});

describe("core/tree", () => {
  const items = [
    {
      id: "src",
      children: [
        { id: "main", children: [] },
        { id: "util" },
      ],
    },
    { id: "readme" },
  ];

  test("traverses, finds nodes and paths, and detects descendants", () => {
    expect(flattenTree(items).map((entry) => entry.node.id)).toEqual([
      "src",
      "main",
      "util",
      "readme",
    ]);
    expect(findTreeNode(items, "util")?.id).toBe("util");
    expect(findTreePath(items, "main").map((node) => node.id)).toEqual(["src", "main"]);
    expect(isDescendantId(items, "src", "util")).toBe(true);
    expect(isDescendantId(items, "src", "readme")).toBe(false);
  });

  test("moves nodes immutably", () => {
    const moved = moveTreeItem(items, {
      fromId: "util",
      toId: "readme",
      position: "before",
    });
    expect(moved.map((node) => node.id)).toEqual(["src", "util", "readme"]);
    expect(items.map((node) => node.id)).toEqual(["src", "readme"]);
    expect(moved[0]?.children?.map((node) => node.id)).toEqual(["main"]);
  });
});

describe("createDisclosure", () => {
  test("wires reactive trigger and panel ARIA attributes", () => {
    const disclosure = createDisclosure({ defaultOpen: false });
    const expanded = disclosure.triggerAttrs["aria-expanded"] as () => string;
    const inert = disclosure.panelAttrs.inert as () => boolean;
    expect(expanded()).toBe("false");
    expect(inert()).toBe(true);
    disclosure.toggle();
    expect(expanded()).toBe("true");
    expect(inert()).toBe(false);
    expect(disclosure.triggerAttrs["aria-controls"]).toBe(disclosure.contentId);
  });
});

describe("createRoving", () => {
  test("moves focus with arrows, Home and End while skipping disabled items", () => {
    const root = document.createElement("div");
    const first = document.createElement("button");
    const middle = document.createElement("button");
    const last = document.createElement("button");
    middle.setAttribute("disabled", "");
    root.append(first, middle, last);
    document.body.appendChild(root);

    const roving = createRoving({
      items: () => [first, middle, last],
      orientation: "vertical",
    });
    first.focus();

    const press = (key: string): boolean =>
      roving.onKeyDown(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));

    expect(press("ArrowDown")).toBe(true);
    expect(document.activeElement).toBe(last);
    expect(press("ArrowDown")).toBe(true);
    expect(document.activeElement).toBe(first);
    expect(press("End")).toBe(true);
    expect(document.activeElement).toBe(last);
    expect(press("Home")).toBe(true);
    expect(document.activeElement).toBe(first);
    expect(press("ArrowRight")).toBe(false);

    root.remove();
  });
});
