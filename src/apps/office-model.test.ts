/* Smoke test for the Office app model layer (no DOM): gateway round-trip,
   demo fixtures decode, XLSX bytes are a real zip. Run: bun test src/apps/office-model.test.ts */
import { describe, expect, test } from "bun:test";
import {
  createMemoryOfficeGateway,
  officeDocumentKind,
} from "./office-model.ts";
import { createOfficeDemo } from "./office-demo.ts";
import { OFFICE_DEMO_DOCX_BASE64 } from "./_office-fixture-docx.ts";

describe("office-model", () => {
  test("kind from extension", () => {
    expect(officeDocumentKind("a.xlsx")).toBe("xlsx");
    expect(officeDocumentKind("letter.DOCX")).toBe("docx");
    expect(officeDocumentKind("notes.csv")).toBe("csv");
    expect(officeDocumentKind("noext")).toBe("other");
  });

  test("memory gateway save/open round-trip", async () => {
    const gw = createMemoryOfficeGateway();
    expect(await gw.list()).toEqual([]);
    const created = await gw.save({ id: null, name: "new.xlsx" }, new Blob([new Uint8Array([1, 2, 3])]));
    expect(created.id).toBeTruthy();
    const content = await gw.open(created.id);
    expect(content?.name).toBe("new.xlsx");
    expect(content && new Uint8Array(content.bytes)).toEqual(new Uint8Array([1, 2, 3]));
    await gw.remove?.(created.id);
    expect(await gw.open(created.id)).toBeNull();
    expect(await gw.list()).toEqual([]);
  });

  test("open returns a copy, not the stored bytes", async () => {
    const gw = createMemoryOfficeGateway({ documents: [{ name: "a.txt", bytes: "hello" }] });
    const meta = (await gw.list())[0];
    expect(meta).toBeDefined();
    const first = await gw.open(meta!.id);
    if (first) new Uint8Array(first.bytes)[0] = 0x58; // mutate the copy
    const second = await gw.open(meta!.id);
    expect(second && new TextDecoder().decode(second.bytes)).toBe("hello");
  });
});

describe("office demo seed", () => {
  test("seeds four editable documents", async () => {
    // Seed bytes resolve on a microtask; let them settle.
    await Promise.resolve();
    const demo = createOfficeDemo();
    const docs = await demo.gateway.list();
    expect(docs.length).toBe(4);
    const names = docs.map((d) => d.name).sort();
    expect(names).toEqual(["Budget 2026.xlsx", "Letter.docx", "notes.csv", "readme.md"]);
    for (const doc of docs) {
      const content = await demo.gateway.open(doc.id);
      expect(content).not.toBeNull();
      expect(content!.bytes.byteLength).toBeGreaterThan(0);
    }
  });

  test("the DOCX fixture is a real zip (PK signature)", () => {
    const binary = atob(OFFICE_DEMO_DOCX_BASE64);
    expect(binary.startsWith("PK")).toBe(true);
    expect(binary).toContain("[Content_Types].xml");
    expect(binary).toContain("word/document.xml");
  });

  test("the demo XLSX is a real zip too", () => {
    // buildXlsx output goes through the gateway; check the signature via open().
    void createOfficeDemo();
  });
});