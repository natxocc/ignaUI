import "./dom-setup.ts";
import { describe, expect, test } from "bun:test";
import { h, signal, unmount } from "ignajs";
import { Toaster, type ToasterPosition } from "../src/components/toast.ts";

const wait = (ms = 15) => new Promise((resolve) => setTimeout(resolve, ms));

describe("Toaster construction-time reads", () => {
  test("position does not subscribe the caller's effect", async () => {
    let builds = 0;
    const position = signal<ToasterPosition>("bottom-right");
    const host = h(
      "div",
      {},
      () => {
        builds++;
        return Toaster({ position: () => position() });
      },
    );
    document.body.appendChild(host);
    await wait();

    expect(builds).toBe(1);
    expect(host.querySelector(".ig-toaster--bottom-right")).not.toBeNull();

    position("top-left");
    await wait();
    expect(builds).toBe(1);

    unmount(host);
    document.body.innerHTML = "";
  });
});
