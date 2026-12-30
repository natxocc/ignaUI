import "./dom-setup.ts";
import { describe, expect, test } from "bun:test";
import { DataTable } from "../src/components/data-table.ts";
import { locale } from "../src/lang/index.ts";

locale("en");

const wait = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms));

const rows = [
  { id: 1, name: "Open row", status: "open" },
  { id: 2, name: "Locked row", status: "closed" },
];

const columns = [
  { key: "name", header: "Name", type: "text" as const },
  { key: "status", header: "Status", type: "text" as const, editable: false },
];

function toggleRow(root: Element, index: number, checked: boolean): void {
  const boxes = root.querySelectorAll<HTMLInputElement>('tbody input[type="checkbox"]');
  const box = boxes[index]!;
  box.checked = checked;
  box.dispatchEvent(new Event("change", { bubbles: true }));
}

describe("DataTable rowEditable", () => {
  test("only rows passing the predicate offer inline editing", async () => {
    const saved: Array<{ row: typeof rows[number]; original: typeof rows[number] | null }> = [];
    const root = DataTable({
      columns,
      rows,
      rowKey: (row) => row.id,
      select: "multiple",
      editable: true,
      rowEditable: (row) => row.status === "open",
      onSave: (row, original) => saved.push({ row, original }),
    });
    document.body.appendChild(root);
    await wait();

    const bar = root.querySelector(".ig-dt-actions")!;

    toggleRow(root, 1, true);
    await wait();
    expect(bar.querySelector('button[aria-label="Edit"]')).toBeNull();
    toggleRow(root, 1, false);
    await wait();

    toggleRow(root, 0, true);
    await wait();
    const edit = bar.querySelector<HTMLButtonElement>('button[aria-label="Edit"]');
    expect(edit).not.toBeNull();
    edit!.click();
    await wait();

    const editors = root.querySelectorAll<HTMLInputElement>("tbody tr.is-editing input.ig-dt-editor");
    expect(editors).toHaveLength(1);
    editors[0]!.value = "Updated row";
    editors[0]!.dispatchEvent(new Event("input", { bubbles: true }));
    await wait();

    bar.querySelector<HTMLButtonElement>('button[aria-label="Save"]')!.click();
    await wait();
    expect(saved).toHaveLength(1);
    expect(saved[0]!.row.name).toBe("Updated row");
    expect(saved[0]!.row.status).toBe("open");
    expect(saved[0]!.original?.name).toBe("Open row");

    root.remove();
  });

  test("the new draft row stays editable regardless of rowEditable", async () => {
    const root = DataTable({
      columns,
      rows,
      rowKey: (row) => row.id,
      editable: true,
      rowEditable: () => false,
      onSave: () => {},
    });
    document.body.appendChild(root);
    await wait();

    root.querySelector<HTMLButtonElement>(".ig-dt-actions button")!.click();
    await wait();
    const draft = root.querySelector("tbody tr.is-draft");
    expect(draft).not.toBeNull();
    expect(draft!.querySelectorAll("input.ig-dt-editor")).toHaveLength(1);

    root.remove();
  });
});
