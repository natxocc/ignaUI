import "./dom-setup.ts";
import { describe, expect, test } from "bun:test";
import { unmount } from "ignajs";
import { DataTable } from "../src/components/data-table.ts";
import { locale } from "../src/lang/index.ts";

locale("en");

const wait = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms));

const longNote =
  "A very long value that is truncated in the table cell but must be shown in full inside the Winbox without any clipping or ellipsis.";

const rows = [
  { id: 1, name: "Ana", secret: longNote, salary: 1234.5 },
  { id: 2, name: "Luis", secret: "short", salary: 2000 },
];

const columns = [
  { key: "id", header: "ID" },
  { key: "name", header: "Name", type: "text" as const, cell: (r: (typeof rows)[number]) => `Name: ${r.name}` },
  { key: "secret", header: "Secret", type: "text" as const, hide: true },
  { key: "salary", header: "Salary", type: "money" as const, currency: "USD" },
];

function toggleRow(root: Element, index: number, checked: boolean): void {
  const box = root.querySelectorAll<HTMLInputElement>('tbody input[type="checkbox"]')[index]!;
  box.checked = checked;
  box.dispatchEvent(new Event("change", { bubbles: true }));
}

function winbox(): HTMLElement {
  return document.querySelector<HTMLElement>(".ig-dt-view-winbox")!;
}

describe("DataTable view action", () => {
  test("is opt-in and hidden until exactly one row is selected", async () => {
    const off = DataTable({ columns, rows, rowKey: (r) => r.id, select: "multiple" });
    document.body.appendChild(off);
    await wait();
    toggleRow(off, 0, true);
    await wait();
    expect(off.querySelector('button[aria-label="View"]')).toBeNull();
    unmount(off);

    const root = DataTable({
      columns,
      rows,
      rowKey: (r) => r.id,
      select: "multiple",
      viewable: true,
    });
    document.body.appendChild(root);
    await wait();
    expect(root.querySelector('button[aria-label="View"]')).toBeNull();

    toggleRow(root, 0, true);
    toggleRow(root, 1, true);
    await wait();
    expect(root.querySelector('button[aria-label="View"]')).toBeNull();

    toggleRow(root, 1, false);
    await wait();
    const btn = root.querySelector<HTMLButtonElement>('button[aria-label="View"]');
    expect(btn).not.toBeNull();
    unmount(root);
  });

  test("opens a Winbox with every column, including hidden ones, formatted and wrapped", async () => {
    const root = DataTable({
      columns,
      rows,
      rowKey: (r) => r.id,
      select: "multiple",
      viewable: true,
      viewDialog: {
        title: (row) => `Record #${row.id}`,
        width: 500,
        height: 400,
      },
    });
    document.body.appendChild(root);
    await wait();

    toggleRow(root, 0, true);
    await wait();
    root.querySelector<HTMLButtonElement>('button[aria-label="View"]')!.click();
    await wait();

    const box = winbox();
    expect(box).not.toBeNull();
    expect(box.hidden).toBe(false);
    expect(box.querySelector(".ig-winbox-title")!.textContent).toContain("Record #1");

    const items = box.querySelectorAll(".ig-dt-view-item");
    expect(items).toHaveLength(4);
    expect(items[0]!.textContent).toContain("ID");
    expect(items[0]!.textContent).toContain("1");
    expect(items[1]!.querySelector(".ig-dt-view-value")!.textContent).toContain("Name: Ana");
    // Hidden column is present, marked and shown with its full value.
    expect(items[2]!.classList.contains("is-hidden")).toBe(true);
    expect(items[2]!.querySelector(".ig-dt-view-badge")!.textContent).toBe("Hidden");
    expect(items[2]!.querySelector(".ig-dt-view-value")!.textContent).toBe(longNote);
    // Typed formatting is reused.
    expect(items[3]!.querySelector(".ig-dt-view-value")!.textContent).toContain("1,234.50");

    box.querySelector<HTMLButtonElement>(".ig-winbox-action--close")!.click();
    await wait();
    expect(box.hidden).toBe(true);

    unmount(root);
  });

  test("works from a single selected cell and cleans up the Winbox on unmount", async () => {
    const root = DataTable({
      columns,
      rows,
      rowKey: (r) => r.id,
      viewable: true,
    });
    document.body.appendChild(root);
    await wait();

    const cell = root.querySelector<HTMLTableCellElement>(".ig-dt-row .ig-dt-td")!;
    cell.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 }));
    await wait();

    const btn = root.querySelector<HTMLButtonElement>('button[aria-label="View"]');
    expect(btn).not.toBeNull();
    btn!.click();
    await wait();
    expect(winbox()).not.toBeNull();
    expect(winbox().querySelector(".ig-winbox-title")!.textContent).toBe("View");
    expect(winbox().querySelectorAll(".ig-dt-view-item")).toHaveLength(4);

    unmount(root);
    await wait();
    expect(document.querySelector(".ig-dt-view-winbox")).toBeNull();
  });
});
