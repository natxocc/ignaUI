import "./dom-setup.ts";
import { describe, expect, test } from "bun:test";
import { unmount } from "ignajs";
import { Select } from "../src/components/select.ts";

describe("Select item icon", () => {
  test("renders the icon before the option label", () => {
    const el = Select({
      items: [
        { value: "a", label: "Alpha", icon: "●" },
        { value: "b", label: "Beta" },
      ],
    }) as unknown as HTMLElement;
    document.body.append(el);
    const trigger = el.querySelector(".ig-select-trigger") as HTMLElement;
    trigger.click();
    const opts = document.querySelectorAll<HTMLElement>(".ig-select-option");
    expect(opts.length).toBe(2);
    expect(opts[0]!.querySelector(".ig-select-option-icon")?.textContent).toBe("●");
    expect(opts[0]!.querySelector(".ig-select-option-label")?.textContent).toBe("Alpha");
    expect(opts[1]!.querySelector(".ig-select-option-icon")).toBeNull();
    unmount(el);
    document.body.innerHTML = "";
  });
});