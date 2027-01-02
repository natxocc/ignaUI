import "./dom-setup.ts";
import { describe, expect, test } from "bun:test";
import { h, signal, unmount } from "ignajs";
import { Dialog } from "../src/components/dialog.ts";
import { Drawer } from "../src/components/sheet.ts";
import { Combobox } from "../src/components/combobox.ts";

const wait = (ms = 15) => new Promise((resolve) => setTimeout(resolve, ms));

describe("Dialog construction-time reads", () => {
  test("class/style are read on open without subscribing the caller's effect", async () => {
    let builds = 0;
    const open = signal(false);
    const wide = signal(false);
    const host = h(
      "div",
      {},
      () => {
        builds++;
        return Dialog(
          {
            open: () => open(),
            title: "Info",
            class: () => (wide() ? "is-wide" : ""),
            style: () => (wide() ? "width: 900px" : ""),
          },
          "Body",
        );
      },
    );
    document.body.appendChild(host);
    await wait();

    expect(builds).toBe(1);
    wide(true);
    await wait();
    expect(builds).toBe(1);
    expect(document.querySelector(".ig-overlay-panel")).toBeNull();

    open(true);
    await wait();
    const panel = document.querySelector<HTMLElement>(".ig-overlay-panel")!;
    expect(panel.className).toContain("is-wide");
    expect(panel.style.width).toBe("900px");

    open(false);
    await wait(20);
    wide(false);
    await wait();
    expect(builds).toBe(1);

    open(true);
    await wait();
    const panels = document.querySelectorAll<HTMLElement>(".ig-overlay-panel");
    const nextPanel = panels[panels.length - 1]!;
    expect(nextPanel.className).not.toContain("is-wide");
    expect(nextPanel.style.width).toBe("");

    open(false);
    unmount(host);
    document.body.innerHTML = "";
  });

  test("portaled popups inside a Dialog keep focus and accept typing", async () => {
    const open = signal(true);
    const value = signal<string | null>(null);
    const created: string[] = [];
    const host = h(
      "div",
      {},
      Dialog(
        {
          open: () => open(),
          onOpenChange: (v: boolean) => open(v),
          title: "Popup test",
        },
        Combobox({
          items: () => [{ value: "1", label: "Company 1" }],
          value: () => value(),
          onValueChange: (v: string) => value(v),
          placeholder: "Select company",
          creatable: true,
          onCreate: (v: string) => created.push(v),
        }),
      ),
    );
    document.body.appendChild(host);
    await wait();

    document.querySelector<HTMLButtonElement>(".ig-combobox-trigger")!.click();
    await wait();
    const input = document.querySelector<HTMLInputElement>(".ig-command-input")!;
    expect(document.activeElement).toBe(input);

    input.value = "123";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await wait();
    const createRow = document.querySelector<HTMLElement>(".ig-command-item.is-create");
    expect(createRow).not.toBeNull();

    createRow!.click();
    await wait();
    expect(created).toEqual(["123"]);
    expect(value()).toBe("123");

    open(false);
    await wait(20);
    unmount(host);
    document.body.innerHTML = "";
  });

  test("Drawer keeps its class and reads it on open", async () => {
    const open = signal(true);
    const root = Drawer({ open, side: "right", class: "ig-test-drawer" }, "Body");
    document.body.appendChild(root);
    await wait();

    const panel = document.querySelector<HTMLElement>(".ig-overlay-panel")!;
    expect(panel.className).toContain("ig-test-drawer");

    open(false);
    unmount(root);
    document.body.innerHTML = "";
  });
});
