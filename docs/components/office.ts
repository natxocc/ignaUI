import type { ComponentPage } from "../page.ts";

const demoCode = `// import { signal } from "ignajs";
// import { Office, createOfficeDemo } from "ignaui/apps";
// import "ignaui/apps.css";

const demo = createOfficeDemo();
const currentId = signal(demo.gateway.documents[0]?.id ?? null);

return div(
  { style: "display:flex;flex-direction:column;gap:.5rem;height:680px;" },
  [
    div({ style: "display:flex;gap:.5rem;flex-wrap:wrap;" },
      demo.gateway.documents.map((doc) =>
        Button(
          {
            variant: () => (currentId() === doc.id ? "default" : "outline"),
            size: "sm",
            onclick: () => currentId(doc.id),
          },
          doc.name,
        ),
      ),
    ),
    Office({ gateway: demo.gateway, documentId: currentId, fill: true }),
  ],
);`;

const directCode = `// import { Office, buildXlsx } from "ignaui";
// import "ignaui/apps.css";
// No gateway: pass bytes straight through (or a URL string, a File…).

const bytes = buildXlsx({
  sheetName: "People",
  columns: [{ key: "name", header: "Name" }, { key: "score", header: "Score" }],
  rows: [{ name: "Ann", score: 10 }, { name: "Bo", score: 7 }],
});

return div({ style: "height:560px;" }, [
  Office({ src: bytes, name: "people.xlsx", editable: true }),
]);`;

const gatewayCode = `// The OfficeGateway contract, hand-rolled: Office persists through it.
// Any backend fits — DARE's gateway will store documents in MariaDB
// behind session auth and expose the same four methods.

const store = new Map(); // id → { name, bytes }
let nextId = 1;

const gateway = {
  async list() {
    return [...store.entries()].map(([id, doc]) => ({
      id, name: doc.name, size: doc.bytes.byteLength,
    }));
  },
  async open(id) {
    const doc = store.get(id);
    return doc ? { bytes: doc.bytes.slice(0), name: doc.name } : null;
  },
  async save(target, file) {
    const id = target.id ?? "doc-" + nextId++;
    store.set(id, { name: target.name, bytes: await file.arrayBuffer() });
    return { id, name: target.name };
  },
  async remove(id) { store.delete(id); },
};

// Seed one document, then edit it:
gateway.save({ id: null, name: "scratch.xlsx" },
  new Blob([buildXlsx({ rows: [{ a: 1, b: 2 }] })]));

const currentId = signal(null);
return div({ style: "display:flex;flex-direction:column;gap:.5rem;height:640px;" }, [
  Office({ gateway, documentId: currentId, onDocumentChange: (meta) => {
    if (meta) currentId(meta.id);
  }, fill: true }),
]);`;

export const officePage: ComponentPage = {
  id: "office",
  title: "Office",
  kind: "app",
  description:
    "Online Excel (XLSX) and Word (DOCX) editing with an Office-365-style toolbar: formula bar with function autocomplete as you type `=`, spreadsheet grid with sheet tabs, rich document editing, comments and real-time collaboration. The editing engine is @p10node/office-engine: it reads and writes the original formats, so files saved here open in desktop Excel/Word and back without corruption. Office is transport-agnostic — it persists through an OfficeGateway you provide (DARE's gateway, a REST gateway, or the in-memory one for demos) and follows the page theme, so it drops into any site.",
  demos: [
    { id: "documents", label: "Demo documents (gateway)", code: demoCode },
    { id: "direct", label: "Direct source (bytes)", code: directCode },
    { id: "gateway", label: "Hand-rolled gateway", code: gatewayCode },
  ],
  usage: `Office({
  gateway,            // OfficeGateway: list / open / save / remove
  documentId,         // reactive id of the document in view
  src,                // or pass bytes / File / URL directly (wins over gateway)
  name,               // display name; its extension tells the format
  editable,            // start in edit mode (default true)
  onSave,              // override saving (default: through the gateway)
  onDirtyChange,       // unsaved changes flag
  theme,               // "light" | "dark" | "auto" (default: page .dark)
  locale,              // BCP 47 tag for number/date input ("es-ES" reads 1,5)
  collab,              // real-time collaboration options
  fill,                // stretch to fill the parent box
})`,
  props: [
    {
      name: "gateway",
      type: "OfficeGateway",
      description:
        "Where documents come from and go to: list(), open(id), save(target, file) and optional remove(id). Implementations live outside the library; createMemoryOfficeGateway() is the in-memory fixture and createOfficeDemo() seeds it with demo files.",
    },
    {
      name: "documentId",
      type: "PropValue<string | null>",
      description:
        "The document in view. Changing it loads the new bytes through the gateway; onDocumentChange reports what got opened.",
    },
    {
      name: "src",
      type: "PropValue<Blob | File | ArrayBuffer | Uint8Array | string | URL | null>",
      description:
        "Direct document source, bypassing the gateway. A string is fetched as a URL (Range requests when the server supports them).",
    },
    {
      name: "name",
      type: "PropValue<string>",
      description:
        "Display name; its extension also tells the format of a source without one.",
    },
    {
      name: "editable",
      type: "PropValue<boolean>",
      default: "true",
      description: "Start in edit mode instead of view.",
    },
    {
      name: "onSave",
      type: "(file: Blob, name: string) => void | Promise<void>",
      description:
        "Override the save path. Without it, saves persist through the gateway (or download when there is none). Throwing keeps the document dirty.",
    },
    {
      name: "onDirtyChange",
      type: "(dirty: boolean) => void",
      description: "Fires when the document gets / loses unsaved changes.",
    },
    {
      name: "theme",
      type: 'PropValue<"light" | "dark" | "auto">',
      description:
        "Editor chrome scheme. Default follows the page's `.dark` class, so the toolbar matches the site theme.",
    },
    {
      name: "locale",
      type: "PropValue<string>",
      description:
        "BCP 47 tag for number/date display and typed numbers (\"es-ES\" reads 1,5). Formulas keep English function names, as Excel does.",
    },
    {
      name: "strings",
      type: "PropValue<StringsOverride>",
      description: "UI text overrides, key by key (engine `Strings` shape).",
    },
    {
      name: "comments",
      type: "PropValue<CommentOptions | false>",
      description:
        "Document comments stored in the file and shared with collaborators; false hides them.",
    },
    {
      name: "fonts",
      type: "PropValue<readonly FontSource[]>",
      description:
        "Font files for exact document layout (the engine ships none): Calibri, Cambria, Arial, Times New Roman…",
    },
    {
      name: "collab",
      type: "PropValue<CollabOptions>",
      description:
        "Real-time collaboration: { transport, room, user, base? }. Everyone opening the same base document in the same room edits together.",
    },
    {
      name: "fill",
      type: "PropValue<boolean>",
      description: "Stretch to fill the parent box (the parent must constrain the height).",
    },
  ],
  events: [
    {
      name: "onDocumentChange",
      type: "(meta: OfficeDocumentMeta | null) => void",
      description: "Reports the document being edited (id, name) after it opens.",
    },
    {
      name: "onDirtyChange",
      type: "(dirty: boolean) => void",
      description: "Unsaved-changes flag, as the engine sees it.",
    },
    {
      name: "onError",
      type: "(error: Error) => void",
      description: "Open/save failures (console.error when omitted).",
    },
    {
      name: "onRename",
      type: "(name: string) => void",
      description: "File → Rename: the new name, extension included.",
    },
    {
      name: "onReady",
      type: "(viewer: MountedViewer) => void",
      description:
        "The mounted viewer: controller (zoom, save, undo…), update() and destroy().",
    },
  ],
};