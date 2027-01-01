import "./dom-setup.ts";
import { describe, expect, test } from "bun:test";
import { locale } from "../src/lang/index.ts";
import { createExpandedSet } from "../src/core/expanded.ts";
import { List } from "../src/components/list.ts";
import { Sidebar } from "../src/components/sidebar.ts";

locale("en");

const wait = (ms = 15) => new Promise((resolve) => setTimeout(resolve, ms));

describe("createExpandedSet overrides", () => {
  test("fallback opens unset keys and an explicit close overrides it", () => {
    const expanded = createExpandedSet();
    expect(expanded.isOpen("group", true)).toBe(true);
    expect(expanded.isOpen("group")).toBe(false);

    expanded.toggle("group", true);
    expect(expanded.isOpen("group", true)).toBe(false);

    expanded.toggle("group", true);
    expect(expanded.isOpen("group", true)).toBe(true);
  });
});

describe("Sidebar group overrides", () => {
  test("defaultOpen groups can be closed and reopened without the fallback reopening them", async () => {
    const root = Sidebar({
      items: [
        {
          label: "Group",
          defaultOpen: true,
          children: [{ label: "Child", href: "/child" }],
        },
      ],
    });
    document.body.appendChild(root);
    await wait();

    const trigger = root.querySelector<HTMLButtonElement>(".ig-sidebar-group-item")!;
    const sublist = root.querySelector<HTMLElement>(".ig-sidebar-sublist")!;
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(sublist.hidden).toBe(false);

    trigger.click();
    await wait();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(sublist.hidden).toBe(true);

    trigger.click();
    await wait();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(sublist.hidden).toBe(false);
    root.remove();
  });
});

describe("List roving selection", () => {
  test("moves focus and selection with arrows, skipping disabled rows and wrapping", async () => {
    const picked: string[] = [];
    const root = List({
      items: [
        { id: "a", title: "Alpha" },
        { id: "b", title: "Beta", disabled: true },
        { id: "c", title: "Gamma" },
      ],
      selected: "a",
      onSelect: (id) => picked.push(id),
    });
    document.body.appendChild(root);
    await wait();

    const rowA = root.querySelector<HTMLElement>('.ig-list-item[data-key="a"]')!;
    const key = (row: HTMLElement, k: string): void => {
      row.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
    };
    rowA.focus();
    key(rowA, "ArrowDown");
    await wait();
    expect((document.activeElement as HTMLElement).dataset.key).toBe("c");
    expect(picked).toEqual(["c"]);

    const rowC = root.querySelector<HTMLElement>('.ig-list-item[data-key="c"]')!;
    key(rowC, "ArrowDown");
    await wait();
    expect((document.activeElement as HTMLElement).dataset.key).toBe("a");
    expect(picked).toEqual(["c", "a"]);
    root.remove();
  });
});
