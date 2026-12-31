import "./dom-setup.ts";
import { describe, expect, test } from "bun:test";
import { h, signal, unmount } from "ignajs";
import { Tabs } from "../src/components/tabs.ts";

const wait = (ms = 15) => new Promise((resolve) => setTimeout(resolve, ms));

describe("Tabs construction-time reads", () => {
  test("items and keepAlive do not subscribe the caller's effect", async () => {
    let builds = 0;
    const items = signal([
      { value: "a", label: "A", content: "Content A" },
      { value: "b", label: "B", content: "Content B" },
    ]);
    const keepAlive = signal(false);
    const host = h(
      "div",
      {},
      () => {
        builds++;
        return Tabs({ items: () => items(), keepAlive: () => keepAlive() });
      },
    );
    document.body.appendChild(host);
    await wait();

    expect(builds).toBe(1);
    expect(
      host.querySelector('.ig-tabs-trigger[aria-selected="true"]')?.textContent,
    ).toContain("A");
    expect(host.textContent).toContain("Content A");

    items([...items(), { value: "c", label: "C", content: "Content C" }]);
    await wait();
    expect(builds).toBe(1);

    keepAlive(true);
    await wait();
    expect(builds).toBe(1);

    unmount(host);
    document.body.innerHTML = "";
  });
});
