import "./dom-setup.ts";
import { afterEach, describe, expect, test } from "bun:test";
import { signal, unmount } from "ignajs";
import { Command, type CommandItem } from "../src/components/command.ts";

const wait = (ms = 30) => new Promise((resolve) => setTimeout(resolve, ms));

const roots: Element[] = [];

afterEach(() => {
  for (const root of roots.splice(0)) unmount(root);
  document.body.innerHTML = "";
});

function setup(
  containerWidth: number,
  contentWidth: () => number,
  viewportWidth = 1024,
  autosize = true,
) {
  Object.defineProperty(document.documentElement, "clientWidth", {
    configurable: true,
    value: viewportWidth,
  });
  const container = document.createElement("div");
  document.body.appendChild(container);
  Object.defineProperty(container, "clientWidth", {
    configurable: true,
    value: containerWidth,
  });
  const root = Command({
    items: [{ value: "short", label: "Short" }, { value: "long", label: "Long label" }],
    placeholder: "Search",
    autosize,
  }) as HTMLElement;
  Object.defineProperty(root, "offsetWidth", {
    configurable: true,
    get: () =>
      root.style.width === "max-content"
        ? contentWidth()
        : parseFloat(root.style.width) || 0,
  });
  container.appendChild(root);
  roots.push(root);
  return { container, root };
}

describe("Command autosize", () => {
  test("grows to fit content wider than the container", async () => {
    const { root } = setup(120, () => 320);
    await wait();
    expect(root.style.width).toBe("320px");
  });

  test("never shrinks below the container width", async () => {
    const { root } = setup(200, () => 80);
    await wait();
    expect(root.style.width).toBe("200px");
  });

  test("caps the width to the viewport minus padding", async () => {
    const { root } = setup(120, () => 2000, 500);
    await wait();
    expect(root.style.width).toBe("484px");
  });

  test("re-measures when items change", async () => {
    let content = 320;
    const items = signal<CommandItem[]>([
      { value: "short", label: "Short" },
    ]);
    const container = document.createElement("div");
    document.body.appendChild(container);
    Object.defineProperty(document.documentElement, "clientWidth", {
      configurable: true,
      value: 1024,
    });
    Object.defineProperty(container, "clientWidth", {
      configurable: true,
      value: 120,
    });
    const root = Command({
      items: () => items(),
      placeholder: "Search",
      autosize: true,
    }) as HTMLElement;
    Object.defineProperty(root, "offsetWidth", {
      configurable: true,
      get: () =>
        root.style.width === "max-content" ? content : parseFloat(root.style.width) || 0,
    });
    container.appendChild(root);
    roots.push(root);

    await wait();
    expect(root.style.width).toBe("320px");

    content = 480;
    items([{ value: "long", label: "A much longer label" }]);
    await wait();
    expect(root.style.width).toBe("480px");
  });

  test("without autosize the width is left untouched", async () => {
    const { root } = setup(120, () => 320, 1024, false);
    await wait();
    expect(root.classList.contains("is-autosize")).toBe(false);
    expect(root.style.width).toBe("");
  });
});
