import "./dom-setup.ts";
import { describe, expect, test } from "bun:test";
import { h, signal, unmount } from "ignajs";
import { Dialog } from "../src/components/dialog.ts";
import { Drawer } from "../src/components/sheet.ts";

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
