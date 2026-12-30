import "./dom-setup.ts";
import { describe, expect, test } from "bun:test";
import { createPopper } from "../src/primitives/popper.ts";

function setup(anchorWidth: number, contentWidth: number) {
  Object.defineProperty(document.documentElement, "clientWidth", {
    configurable: true,
    value: 1024,
  });
  Object.defineProperty(document.documentElement, "clientHeight", {
    configurable: true,
    value: 768,
  });
  const anchor = document.createElement("button");
  const floating = document.createElement("div");
  document.body.append(anchor, floating);

  const rect = {
    width: anchorWidth,
    height: 32,
    top: 100,
    bottom: 132,
    left: 100,
    right: 100 + anchorWidth,
    x: 100,
    y: 100,
    toJSON: () => ({}),
  } as DOMRect;
  anchor.getBoundingClientRect = () => rect;

  Object.defineProperty(floating, "offsetWidth", {
    configurable: true,
    get: () =>
      floating.style.width === "max-content"
        ? contentWidth
        : parseFloat(floating.style.width) || 0,
  });
  Object.defineProperty(floating, "offsetHeight", {
    configurable: true,
    get: () => 100,
  });

  return { anchor, floating };
}

describe("popper autosize", () => {
  test("grows to fit content wider than the anchor", () => {
    const { anchor, floating } = setup(120, 320);
    const dispose = createPopper(anchor, floating, { autosize: true });
    expect(floating.style.width).toBe("320px");
    dispose();
    anchor.remove();
    floating.remove();
  });

  test("never shrinks below the anchor width", () => {
    const { anchor, floating } = setup(200, 80);
    const dispose = createPopper(anchor, floating, { autosize: true });
    expect(floating.style.width).toBe("200px");
    dispose();
    anchor.remove();
    floating.remove();
  });

  test("caps the width to the viewport minus padding", () => {
    const { anchor, floating } = setup(120, 2000);
    Object.defineProperty(document.documentElement, "clientWidth", {
      configurable: true,
      value: 500,
    });
    const dispose = createPopper(anchor, floating, { autosize: true });
    expect(floating.style.width).toBe("484px");
    dispose();
    anchor.remove();
    floating.remove();
  });

  test("autosize takes precedence over matchWidth", () => {
    const { anchor, floating } = setup(120, 320);
    const dispose = createPopper(anchor, floating, {
      matchWidth: true,
      autosize: true,
    });
    expect(floating.style.width).toBe("320px");
    dispose();
    anchor.remove();
    floating.remove();
  });
});
