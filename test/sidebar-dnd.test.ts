import "./dom-setup.ts";
import { describe, expect, test } from "bun:test";
import { signal } from "ignajs";
import { locale } from "../src/lang/index.ts";
import { Sidebar } from "../src/components/sidebar.ts";
import { moveTreeItem, type DragMove } from "../src/core/dnd.ts";
import type { SidebarItem } from "../src/components/sidebar.ts";

locale("en");

const wait = (ms = 15) => new Promise((resolve) => setTimeout(resolve, ms));

const stubRect = (el: Element, height = 40): void => {
  (el as HTMLElement).getBoundingClientRect = () =>
    ({ left: 0, top: 0, width: 160, height, right: 160, bottom: height, x: 0, y: 0, toJSON() {} }) as DOMRect;
};

const drag = (el: Element, type: string, clientY = 0): void => {
  el.dispatchEvent(
    new MouseEvent(type, { bubbles: true, cancelable: true, clientY }),
  );
};

const byId = (root: Element, id: string): HTMLElement =>
  root.querySelector<HTMLElement>(`.ig-sidebar-item[data-sidebar-id="${id}"]`)!;

const findItem = (items: SidebarItem[], id: string): SidebarItem | undefined => {
  for (const item of items) {
    if (item.id === id) return item;
    const found = findItem(item.children ?? [], id);
    if (found) return found;
  }
  return undefined;
};

describe("Sidebar drag and drop", () => {
  test("is opt-in: no drag attributes or handlers when draggable is false", async () => {
    const root = Sidebar({
      items: [{ id: "home", label: "Home" }],
    });
    document.body.appendChild(root);
    await wait();
    expect(byId(root, "home").hasAttribute("draggable")).toBe(false);
    root.remove();
  });

  test("reorders with before/after and calls onMove without mutating items", async () => {
    const items = signal<SidebarItem[]>([
      { id: "home", label: "Home" },
      {
        id: "projects",
        label: "Projects",
        defaultOpen: true,
        children: [
          { id: "alpha", label: "Alpha" },
          { id: "beta", label: "Beta" },
        ],
      },
    ]);
    const moves: DragMove[] = [];
    const root = Sidebar({
      items,
      draggable: true,
      onMove: (move) => {
        moves.push(move);
        items(moveTreeItem(items(), move));
      },
    });
    document.body.appendChild(root);
    await wait();

    const home = byId(root, "home");
    const alpha = byId(root, "alpha");
    stubRect(alpha);
    drag(home, "dragstart");
    expect(home.classList.contains("is-dragging")).toBe(true);
    drag(alpha, "dragover", 35);
    expect(alpha.dataset.drop).toBe("after");
    drag(alpha, "drop", 35);
    await wait();

    expect(moves).toEqual([{ fromId: "home", toId: "alpha", position: "after" }]);
    const projects = findItem(items(), "projects")!;
    expect(projects.children?.map((item) => item.id)).toEqual(["alpha", "home", "beta"]);
    root.remove();
  });

  test("allows inside drops only on existing groups and auto-opens the target", async () => {
    const items = signal<SidebarItem[]>([
      { id: "home", label: "Home" },
      {
        id: "projects",
        label: "Projects",
        children: [{ id: "alpha", label: "Alpha" }],
      },
    ]);
    const moves: DragMove[] = [];
    const root = Sidebar({
      items,
      draggable: true,
      onMove: (move) => {
        moves.push(move);
        items(moveTreeItem(items(), move));
      },
    });
    document.body.appendChild(root);
    await wait();

    const projects = byId(root, "projects");
    const sublist = root.querySelector<HTMLElement>(".ig-sidebar-sublist")!;
    expect(sublist.hidden).toBe(true);
    stubRect(projects);

    drag(byId(root, "home"), "dragstart");
    drag(projects, "dragover", 20);
    expect(projects.dataset.drop).toBe("inside");
    drag(projects, "drop", 20);
    await wait();

    expect(moves).toEqual([{ fromId: "home", toId: "projects", position: "inside" }]);
    expect(findItem(items(), "projects")!.children?.map((item) => item.id)).toEqual(["alpha", "home"]);
    expect(root.querySelector<HTMLElement>(".ig-sidebar-sublist")!.hidden).toBe(false);
    root.remove();
  });

  test("keeps explicit group expansion keyed by id across reordering", async () => {
    const items = signal<SidebarItem[]>([
      {
        id: "a",
        label: "Group A",
        defaultOpen: true,
        children: [{ id: "a-child", label: "A child" }],
      },
      {
        id: "b",
        label: "Group B",
        defaultOpen: true,
        children: [{ id: "b-child", label: "B child" }],
      },
    ]);
    const root = Sidebar({
      items,
      draggable: true,
      onMove: (move) => items(moveTreeItem(items(), move)),
    });
    document.body.appendChild(root);
    await wait();

    byId(root, "a").click();
    await wait();
    expect(byId(root, "a").getAttribute("aria-expanded")).toBe("false");

    const groupA = byId(root, "a");
    stubRect(groupA);
    drag(byId(root, "b"), "dragstart");
    drag(groupA, "dragover", 5);
    drag(groupA, "drop", 5);
    await wait();

    expect(items().map((item) => item.id)).toEqual(["b", "a"]);
    const groupAAfter = byId(root, "a");
    expect(groupAAfter.getAttribute("aria-expanded")).toBe("false");
    expect(
      groupAAfter.closest("li")?.querySelector<HTMLElement>(".ig-sidebar-sublist")?.hidden,
    ).toBe(true);
    root.remove();
  });

  test("excludes disabled and id-less items and blocks descendant cycles", async () => {
    const items = signal<SidebarItem[]>([
      {
        id: "group",
        label: "Group",
        defaultOpen: true,
        children: [{ id: "child", label: "Child" }],
      },
      { id: "locked", label: "Locked", disabled: true },
      { label: "No id" },
    ]);
    const moves: DragMove[] = [];
    const root = Sidebar({
      items,
      draggable: true,
      onMove: (move) => moves.push(move),
    });
    document.body.appendChild(root);
    await wait();

    const group = byId(root, "group");
    const child = byId(root, "child");
    const locked = byId(root, "locked");
    const noId = root.querySelector<HTMLElement>(".ig-sidebar-item:not([data-sidebar-id])")!;
    expect(group.hasAttribute("draggable")).toBe(true);
    expect(child.hasAttribute("draggable")).toBe(true);
    expect(locked.hasAttribute("draggable")).toBe(false);
    expect(noId.hasAttribute("draggable")).toBe(false);

    stubRect(child);
    drag(group, "dragstart");
    drag(child, "dragover", 35);
    expect(child.dataset.drop).toBeUndefined();
    drag(child, "drop", 35);
    await wait();
    expect(moves).toEqual([]);
    root.remove();
  });
});
