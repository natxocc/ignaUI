import "./dom-setup.ts";
import { afterEach, describe, expect, test } from "bun:test";
import { signal, unmount } from "ignajs";
import { Combobox, type ComboboxItem } from "../src/components/combobox.ts";

const wait = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms));

afterEach(() => {
  document.body.innerHTML = "";
});

function mountCombobox(props: Parameters<typeof Combobox>[0]): Element {
  const root = Combobox(props);
  document.body.appendChild(root);
  return root;
}

function typeQuery(value: string): void {
  const input = document.querySelector<HTMLInputElement>(".ig-command-input")!;
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

function row(value: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`.ig-command-item[data-command-item="${value}"]`);
}

describe("Combobox created values", () => {
  test("a created value can be deleted and its selection is cleared", async () => {
    const value = signal<string | null>(null);
    const deleted: string[] = [];
    const root = mountCombobox({
      items: [{ value: "fixed", label: "Fixed" }],
      value: () => value(),
      onValueChange: (next: string) => value(next),
      creatable: true,
      onDelete: (next: string) => deleted.push(next),
    });
    await wait();

    const trigger = root.querySelector<HTMLButtonElement>(".ig-combobox-trigger")!;
    trigger.click();
    await wait();
    typeQuery("beta");
    await wait();
    document.querySelector<HTMLElement>(".ig-command-item.is-create")!.click();
    await wait();
    expect(value()).toBe("beta");

    trigger.click();
    await wait();
    expect(row("fixed")?.querySelector(".ig-command-delete")).toBeNull();
    const createdRow = row("beta")!;
    expect(createdRow.querySelector(".ig-command-delete")).not.toBeNull();

    createdRow.querySelector<HTMLButtonElement>(".ig-command-delete")!.click();
    await wait();
    expect(deleted).toEqual(["beta"]);
    expect(value()).toBe("");
    expect(row("beta")).toBeNull();

    unmount(root);
  });

  test("a created value mirrored into items keeps its delete action", async () => {
    const value = signal("");
    const items = signal<ComboboxItem[]>([{ value: "1", label: "Empresa 1" }]);
    const deleted: string[] = [];
    const root = mountCombobox({
      items: () => items(),
      value: () => value() || null,
      onValueChange: (next: string) => value(next),
      creatable: true,
      onCreate: (next: string) => {
        items([...items(), { value: next, label: `Empresa ${next}` }]);
        value(next);
      },
      onDelete: (next: string) => {
        deleted.push(next);
        items(items().filter((item) => item.value !== next));
      },
    });
    await wait();

    const trigger = root.querySelector<HTMLButtonElement>(".ig-combobox-trigger")!;
    trigger.click();
    await wait();
    typeQuery("42");
    await wait();
    document.querySelector<HTMLElement>(".ig-command-item.is-create")!.click();
    await wait();
    expect(value()).toBe("42");
    expect(items().map((item) => item.value)).toEqual(["1", "42"]);

    trigger.click();
    await wait();
    expect(row("1")?.querySelector(".ig-command-delete")).toBeNull();
    const createdRow = row("42")!;
    expect(createdRow.textContent).toContain("Empresa 42");
    createdRow.querySelector<HTMLButtonElement>(".ig-command-delete")!.click();
    await wait();

    expect(deleted).toEqual(["42"]);
    expect(value()).toBe("");
    expect(items().map((item) => item.value)).toEqual(["1"]);
    expect(row("42")).toBeNull();

    unmount(root);
  });

  test("deleting a created value removes it from a multiple selection", async () => {
    const value = signal<string[]>([]);
    const deleted: string[] = [];
    const root = mountCombobox({
      multiple: true,
      items: [],
      value: () => value(),
      onValueChange: (next: string[]) => value(next),
      creatable: true,
      onDelete: (next: string) => deleted.push(next),
    });
    await wait();

    const trigger = root.querySelector<HTMLButtonElement>(".ig-combobox-trigger")!;
    trigger.click();
    await wait();
    typeQuery("alpha");
    await wait();
    document.querySelector<HTMLElement>(".ig-command-item.is-create")!.click();
    await wait();
    typeQuery("beta");
    await wait();
    document.querySelector<HTMLElement>(".ig-command-item.is-create")!.click();
    await wait();
    expect(value()).toEqual(["alpha", "beta"]);

    typeQuery("");
    await wait();
    row("alpha")!.querySelector<HTMLButtonElement>(".ig-command-delete")!.click();
    await wait();

    expect(deleted).toEqual(["alpha"]);
    expect(value()).toEqual(["beta"]);
    expect(row("alpha")).toBeNull();
    expect(row("beta")).not.toBeNull();

    unmount(root);
  });
});
