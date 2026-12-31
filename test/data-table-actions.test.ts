import "./dom-setup.ts";
import { describe, expect, test } from "bun:test";
import { h, signal, unmount } from "ignajs";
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

    unmount(root);
  });

  test("server mode debounces search, skips local filtering and wires controlled pagination", async () => {
    const changes: { global: string }[] = [];
    const pages: number[] = [];
    const page = signal(1);
    const pageCount = signal(2);
    const data = signal([
      { id: 1, name: "Ana", role: "Admin" },
      { id: 2, name: "Luis", role: "Editor" },
    ]);
    const root = DataTable<{ id: number; name: string; role: string }>({
      columns,
      rows: data,
      rowKey: (row) => row.id,
      mode: "pagination",
      pageSize: 2,
      server: true,
      filterDebounceMs: 25,
      page,
      pageCount,
      onPageChange: (next) => {
        pages.push(next);
        page(next);
      },
      onFilterChange: (state) => {
        changes.push({ global: state.global });
      },
    });
    document.body.appendChild(root);
    await wait();

    const search = root.querySelector<HTMLInputElement>(
      "input.ig-dt-global-filter, .ig-dt-global-filter input",
    )!;
    search.value = "zz";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    expect(changes).toHaveLength(0);
    await wait(10);
    expect(changes).toHaveLength(0);
    await wait(30);
    expect(changes).toHaveLength(1);
    expect(changes[0]!.global).toBe("zz");
    // Server rows are authoritative: search must not filter them locally.
    expect(root.querySelectorAll("tbody .ig-dt-row").length).toBe(2);

    const pageTwo = Array.from(
      root.querySelectorAll<HTMLButtonElement>(".ig-pagination-num"),
    ).find((button) => button.textContent?.trim() === "2")!;
    pageTwo.click();
    await wait();
    expect(pages).toEqual([2]);
    expect(
      root.querySelector<HTMLButtonElement>('.ig-pagination-num[aria-current="page"]')
        ?.textContent,
    ).toBe("2");
    unmount(root);
  });

  test("date column filter shows translated placeholder text, not a getter", async () => {
    const root = DataTable({
      columns: [{ key: "day", header: "Day", filter: "date" as const }],
      rows: [{ id: 1, day: "2026-01-01" }],
    });
    document.body.appendChild(root);
    await wait();
    root.querySelector<HTMLButtonElement>(".ig-dt-filter-btn")!.click();
    await wait();
    const placeholder = document.body.querySelector(".ig-dt-filter-pop .ig-datepicker-placeholder");
    expect(placeholder?.textContent).toBe("Select range");
    expect(placeholder?.textContent).not.toContain("=>");
    unmount(root);
  });

  test("called inside a reactive child getter, viewport writes do not rebuild it in a loop", async () => {
    const proto = HTMLElement.prototype as any;
    const original = Object.getOwnPropertyDescriptor(proto, "clientWidth");
    Object.defineProperty(proto, "clientWidth", {
      configurable: true,
      get: () => 420,
    });
    try {
      let builds = 0;
      const show = signal(true);
      const host = h(
        "div",
        {},
        () => {
          if (!show()) return null;
          builds++;
          return DataTable({
            columns,
            rows,
            rowKey: (row: Record<string, unknown>) => String(row.id),
            mode: "pagination",
            pageSize: 2,
          });
        },
      );
      document.body.appendChild(host);
      await wait(60);
      expect(builds).toBe(1);
      show(false);
      await wait();
      expect(builds).toBe(1);
      unmount(host);
    } finally {
      if (original) Object.defineProperty(proto, "clientWidth", original);
      else delete proto.clientWidth;
    }
  });

  test("contextmenu inside a reactive child getter keeps the table mounted and shows the menu", async () => {
    let builds = 0;
    const host = h(
      "div",
      {},
      () => {
        builds++;
        return DataTable({
          columns,
          rows,
          rowKey: (row: Record<string, unknown>) => String(row.id),
          mode: "pagination",
          pageSize: 2,
        });
      },
    );
    document.body.appendChild(host);
    await wait();

    const cell = host.querySelector<HTMLTableCellElement>("tbody td")!;
    expect(cell).not.toBeNull();
    cell.dispatchEvent(
      new MouseEvent("contextmenu", { bubbles: true, clientX: 12, clientY: 12 }),
    );
    await wait();

    expect(builds).toBe(1);
    const menu = document.body.querySelector(".ig-menu");
    expect(menu).not.toBeNull();
    expect(menu!.textContent).toContain("Export CSV");

    unmount(host);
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

    unmount(root);
    unmount(root2);
  });
});
