import { buildXlsx } from "../components/data-table-xls.ts";
import { createMemoryOfficeGateway } from "./office-model.ts";
import type { MemoryOfficeGateway } from "./office-model.ts";
import { OFFICE_DEMO_DOCX_BASE64 } from "./_office-fixture-docx.ts";

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/** A small real XLSX with formulas, built by the dependency-free writer. */
function demoXlsx(): Uint8Array {
  return buildXlsx({
    sheetName: "Sales",
    columns: [
      { key: "region", header: "Region" },
      { key: "q1", header: "Q1" },
      { key: "q2", header: "Q2" },
      { key: "total", header: "Total" },
    ],
    rows: [
      { region: "North", q1: 1200, q2: 1450, total: "=B2+C2" },
      { region: "South", q1: 980, q2: 1120, total: "=B3+C3" },
      { region: "East", q1: 1310, q2: 1290, total: "=B4+C4" },
      { region: "West", q1: 760, q2: 890, total: "=B5+C5" },
      { region: "TOTAL", q1: "=SUM(B2:B5)", q2: "=SUM(C2:C5)", total: "=SUM(D2:D5)" },
    ],
  });
}

export interface OfficeDemo {
  /** In-memory gateway seeded with demo documents; pass it to `Office({gateway})`. */
  gateway: MemoryOfficeGateway;
}

/**
 * Demo seed for the Office app: a formula-driven XLSX, a DOCX letter, a CSV
 * (opened as a workbook) and a Markdown note. Everything is editable and saves
 * back to the original format through the in-memory gateway.
 */
export function createOfficeDemo(): OfficeDemo {
  const gateway = createMemoryOfficeGateway({
    documents: [
      { name: "Budget 2026.xlsx", bytes: demoXlsx() },
      { name: "Letter.docx", bytes: base64ToBytes(OFFICE_DEMO_DOCX_BASE64) },
      {
        name: "notes.csv",
        bytes: "item,qty,price\nWidget,12,3.5\nGadget,7,9.99\nDoohickey,3,24.0\n",
      },
      {
        name: "readme.md",
        bytes:
          "# Office demo\n\nOpen any document from the File menu, edit it and save:\n" +
          "- **XLSX** keeps formulas and types\n- **DOCX** round-trips to Word format\n- CSV opens as a workbook\n",
      },
    ],
  });
  return { gateway };
}