import "./dom-setup.ts";
import { describe, expect, test } from "bun:test";
import { DataTable } from "../src/components/data-table.ts";
import { locale } from "../src/lang/index.ts";

locale("en");

const wait = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms));

const rows = [
  { id: 1, name: "Ana", secret: "hidden-1" },
  { id: 2, name: "Luis", secret: "hidden-2" },
];

const columns = [
  { key: "id", header: "ID", editable: false },
  { key: "name", header: "Name", type: "text" as const },
  { key: "secret", header: "Secret", type: "text" as const, hide: true },
];

function toggleRow(root: Element, index: number, checked: boolean): void {
  const boxes = root.querySelectorAll<HTMLInputElement>('tbody input[type="checkbox"]');
  const box = boxes[index]!;
  box.checked = checked;
  box.dispatchEvent(new Event("change", { bubbles: true }));
}

function dialogPanel(): HTMLElement | null {
  return document.querySelector<HTMLElement>(".ig-dt-edit-dialog");
}

function footerButton(panel: HTMLElement, label: string): HTMLButtonElement | null {
  const buttons = panel.querySelectorAll<HTMLButtonElement>(".ig-overlay-footer button");
  return [...buttons].find((b) => (b.textContent ?? "").trim() === label) ?? null;
}

describe("DataTable editMode dialog", () => {
  test("the + action opens a dialog with one Field per editable column, including hidden ones", async () => {
    const root = DataTable({
      columns,
      rows,
      rowKey: (row) => row.id,
      editable: true,
      editMode: "dialog",
      onSave: () => {},
    });
    document.body.appendChild(root);
    await wait();

    root.querySelector<HTMLButtonElement>(".ig-dt-actions button")!.click();
    await wait();

    expect(root.querySelector("tbody tr.is-draft")).toBeNull();
    const panel = dialogPanel();
    expect(panel).not.toBeNull();
    const fields = panel!.querySelectorAll(".ig-dt-dialog-field");
    expect(fields).toHaveLength(2);
    expect(fields[0]!.textContent).toContain("Name");
    expect(fields[1]!.textContent).toContain("Secret");

    footerButton(panel!, "Cancel")!.click();
    await wait(260);
    root.remove();
  });

  test("saving a new row emits onSave with normalized values and null original", async () => {
    const saved: Array<{ row: (typeof rows)[number]; original: (typeof rows)[number] | null }> = [];
    const root = DataTable({
      columns,
      rows,
      rowKey: (row) => row.id,
      editable: true,
      editMode: "dialog",
      onSave: (row, original) => saved.push({ row, original }),
    });
    document.body.appendChild(root);
    await wait();

    root.querySelector<HTMLButtonElement>(".ig-dt-actions button")!.click();
    await wait();
    const panel = dialogPanel()!;
    const inputs = panel.querySelectorAll<HTMLInputElement>("input.ig-dt-editor");
    inputs[0]!.value = "New name";
    inputs[0]!.dispatchEvent(new Event("input", { bubbles: true }));
    inputs[1]!.value = "secret value";
    inputs[1]!.dispatchEvent(new Event("input", { bubbles: true }));
    await wait();

    footerButton(panel, "Save")!.click();
    await wait(260);

    expect(saved).toHaveLength(1);
    expect(saved[0]!.row.name).toBe("New name");
    expect(saved[0]!.row.secret).toBe("secret value");
    expect(saved[0]!.original).toBeNull();
    root.remove();
  });

  test("editing an existing row loads its values and emits onSave with the original row", async () => {
    const saved: Array<{ row: (typeof rows)[number]; original: (typeof rows)[number] | null }> = [];
    const root = DataTable({
      columns,
      rows,
      rowKey: (row) => row.id,
      select: "multiple",
      editable: true,
      editMode: "dialog",
      onSave: (row, original) => saved.push({ row, original }),
    });
    document.body.appendChild(root);
    await wait();

    toggleRow(root, 0, true);
    await wait();
    root.querySelector<HTMLButtonElement>('.ig-dt-actions button[aria-label="Edit"]')!.click();
    await wait();

    const panel = dialogPanel()!;
    const inputs = panel.querySelectorAll<HTMLInputElement>("input.ig-dt-editor");
    expect(inputs).toHaveLength(2);
    expect(inputs[0]!.value).toBe("Ana");
    expect(inputs[1]!.value).toBe("hidden-1");
    inputs[0]!.value = "Ana updated";
    inputs[0]!.dispatchEvent(new Event("input", { bubbles: true }));
    await wait();

    footerButton(panel, "Save")!.click();
    await wait(260);

    expect(saved).toHaveLength(1);
    expect(saved[0]!.row.name).toBe("Ana updated");
    expect(saved[0]!.row.secret).toBe("hidden-1");
    expect(saved[0]!.row.id).toBe(1);
    expect(saved[0]!.original?.name).toBe("Ana");
    root.remove();
  });

  test("Cancel closes the dialog without emitting onSave", async () => {
    let saves = 0;
    let cancels = 0;
    const root = DataTable({
      columns,
      rows,
      rowKey: (row) => row.id,
      editable: true,
      editMode: "dialog",
      editDialog: { onCancel: () => cancels++ },
      onSave: () => saves++,
    });
    document.body.appendChild(root);
    await wait();

    root.querySelector<HTMLButtonElement>(".ig-dt-actions button")!.click();
    await wait();
    footerButton(dialogPanel()!, "Cancel")!.click();
    await wait(300);

    expect(saves).toBe(0);
    expect(cancels).toBe(1);
    expect(dialogPanel()).toBeNull();
    root.remove();
  });

  test("dialogOrder reorders fields and editDialog.field overrides the control", async () => {
    let customWrite: ((v: unknown) => void) | null = null;
    const root = DataTable({
      columns: [
        { key: "name", header: "Name", type: "text" as const, dialogOrder: 2 },
        { key: "secret", header: "Secret", type: "text" as const, hide: true, dialogOrder: 1 },
      ],
      rows,
      rowKey: (row) => row.id,
      editable: true,
      editMode: "dialog",
      editDialog: {
        field: (col, _value, write) => {
          if (col.key !== "name") return false;
          customWrite = write;
          return document.createElement("div");
        },
      },
      onSave: () => {},
    });
    document.body.appendChild(root);
    await wait();

    root.querySelector<HTMLButtonElement>(".ig-dt-actions button")!.click();
    await wait();
    const panel = dialogPanel()!;
    const fields = panel.querySelectorAll(".ig-dt-dialog-field");
    expect(fields[0]!.textContent).toContain("Secret");
    expect(fields[1]!.textContent).toContain("Name");
    expect(customWrite).not.toBeNull();

    footerButton(panel, "Cancel")!.click();
    await wait(260);
    root.remove();
  });
});
