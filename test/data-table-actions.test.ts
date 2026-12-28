import "./dom-setup.ts";
import { describe, expect, test } from "bun:test";
import { signal } from "ignajs";
import { DataTable } from "../src/components/data-table.ts";
import { Button } from "../src/components/button.ts";
import { locale } from "../src/lang/index.ts";
import type { DataTableActionContext } from "../src/components/data-table-types.ts";

locale("en");

const wait = (ms = 15) => new Promise((resolve) => setTimeout(resolve, ms));

const rows = [
  { id: 1, name: "Ana", role: "Admin" },
  { id: 2, name: "Luis", role: "Editor" },
  { id: 3, name: "Marta", role: "Viewer" },
];

const columns = [
  { key: "name", header: "Name", filter: "text" as const },
  { key: "role", header: "Role", filter: "text" as const },
];

describe("DataTable actions", () => {
  test("renders descriptor actions with context, visibility, disabled and danger", async () => {
    const calls: DataTableActionContext<typeof rows[number]>[] = [];
    const root = DataTable({
      columns,
      rows,
      rowKey: (row) => row.id,
      select: "multiple",
      actions: [
        {
          label: "Archive selected",
          icon: "archive",
          danger: true,
          visible: (ctx) => ctx.rows.length > 0,
          onClick: (ctx) => {
            calls.push(ctx);
            ctx.clearSelection();
          },
        },
        {
          label: "Summary",
          text: "Summary",
          variant: "outline",
          disabled: (ctx) => ctx.rows.length !== 1,
          onClick: (ctx) => calls.push(ctx),
        },
      ],
    });
    document.body.appendChild(root);
    await wait();

    const bar = root.querySelector(".ig-dt-actions")!;
    expect(bar.querySelector('button[aria-label="Archive selected"]')).toBeNull();
    const summary = bar.querySelector<HTMLButtonElement>('button[aria-label="Summary"]')!;
    expect(summary.textContent).toContain("Summary");
    expect(summary.disabled).toBe(true);
    expect(summary.className).toContain("ig-btn--outline");

    const checkboxes = root.querySelectorAll<HTMLInputElement>('tbody input[type="checkbox"]');
    expect(checkboxes.length).toBeGreaterThan(0);
    checkboxes[0]!.checked = true;
    checkboxes[0]!.dispatchEvent(new Event("change", { bubbles: true }));
    await wait();

    const archive = bar.querySelector<HTMLButtonElement>('button[aria-label="Archive selected"]')!;
    expect(archive).not.toBeNull();
    expect(archive.className).toContain("ig-dt-action-danger");
    expect(archive.disabled).toBe(false);
    const summaryAfter = bar.querySelector<HTMLButtonElement>('button[aria-label="Summary"]')!;
    expect(summaryAfter.disabled).toBe(false);

    archive.click();
    await wait();
    expect(calls).toHaveLength(1);
    expect(calls[0]!.rows.map((r) => r.name)).toEqual(["Ana"]);
    expect(calls[0]!.rowIndexes).toEqual([0]);
    expect(calls[0]!.selection.rows.map((r) => r.name)).toEqual(["Ana"]);
    expect(calls[0]!.allRows).toHaveLength(3);
    expect(calls[0]!.filteredRows).toHaveLength(3);
    // clearSelection() emptied the selection, so the selection-only action hides again.
    expect(bar.querySelector('button[aria-label="Archive selected"]')).toBeNull();

    root.remove();
  });

  test("accepts raw Child buttons and reactive table data", async () => {
    const data = signal(rows);
    let rawClicks = 0;
    const root = DataTable({
      columns,
      rows: data,
      actions: Button({ onclick: () => rawClicks++ }, "Raw action"),
    });
    document.body.appendChild(root);
    await wait();

    const raw = root.querySelector<HTMLButtonElement>(".ig-dt-actions button")!;
    expect(raw.textContent).toBe("Raw action");
    raw.click();
    expect(rawClicks).toBe(1);

    let filteredCount = -1;
    const root2 = DataTable({
      columns,
      rows: data,
      actions: [
        {
          label: "Count",
          text: "Count",
          onClick: (ctx) => (filteredCount = ctx.filteredRows.length),
        },
      ],
    });
    document.body.appendChild(root2);
    await wait();
    root2.querySelector<HTMLButtonElement>('button[aria-label="Count"]')!.click();
    expect(filteredCount).toBe(3);

    data([...rows, { id: 4, name: "Tom", role: "Editor" }]);
    await wait();
    root2.querySelector<HTMLButtonElement>('button[aria-label="Count"]')!.click();
    expect(filteredCount).toBe(4);

    root.remove();
    root2.remove();
  });
});
