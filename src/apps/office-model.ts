/* ==========================================================================
   Office — document model & gateway contract
   The Office app edits documents through an OfficeGateway: the UI never
   talks to a server directly. Implementations live outside the library
   (DARE's gateway, a REST gateway, the in-memory one below for demos).
   ========================================================================== */

/** Known editable kinds, derived from a document name's extension. */
export type OfficeDocumentKind =
  | "xlsx"
  | "docx"
  | "pptx"
  | "csv"
  | "text"
  | "other";

const EXTENSION_KIND: Record<string, OfficeDocumentKind> = {
  xlsx: "xlsx",
  xlsm: "xlsx",
  xls: "xlsx",
  ods: "xlsx",
  docx: "docx",
  doc: "docx",
  odt: "docx",
  rtf: "docx",
  pptx: "pptx",
  ppt: "pptx",
  odp: "pptx",
  csv: "csv",
  tsv: "csv",
  txt: "text",
  md: "text",
  html: "text",
};

/** Kind of a document from its name (extension), "other" when unknown. */
export function officeDocumentKind(name: string): OfficeDocumentKind {
  const dot = name.lastIndexOf(".");
  if (dot < 0) return "other";
  return EXTENSION_KIND[name.slice(dot + 1).toLowerCase()] ?? "other";
}

/** Metadata of a stored document, as listed by a gateway. */
export interface OfficeDocumentMeta {
  id: string;
  /** Name with extension — the extension is what tells the format. */
  name: string;
  size?: number;
  /** Epoch milliseconds of the last save. */
  modifiedAt?: number;
  owner?: string;
  shared?: boolean;
  readOnly?: boolean;
}

/** Raw bytes of a document, as returned by `OfficeGateway.open`. */
export interface OfficeDocumentContent {
  bytes: ArrayBuffer | Uint8Array;
  /** Stored name; may differ from the requested id's name after a rename. */
  name: string;
}

/** What a save refers to: an existing document, or a new one (id null). */
export interface OfficeSaveTarget {
  id: string | null;
  /** Name with extension, as the user sees it. */
  name: string;
}

/**
 * Transport contract for `Office`. Implementations live outside the UI:
 * DARE's gateway stores documents in MariaDB and serves them through the
 * session-authenticated API; `createMemoryOfficeGateway` is a local fixture
 * for demos, tests and offline prototypes.
 */
export interface OfficeGateway {
  /** Documents the current user can open. */
  list(): Promise<OfficeDocumentMeta[]>;
  /** Bytes of one document; null when it no longer exists. */
  open(id: string): Promise<OfficeDocumentContent | null>;
  /** Persist an edited file. `target.id` is null for a brand-new document. */
  save(target: OfficeSaveTarget, file: Blob): Promise<OfficeDocumentMeta>;
  /** Optional: delete (or trash) a document. */
  remove?(id: string): Promise<void>;
}

export interface MemoryOfficeDocumentSeed {
  id?: string;
  name: string;
  /** Initial bytes; generated empty when omitted. */
  bytes?: ArrayBuffer | Uint8Array | string;
  owner?: string;
}

export interface MemoryOfficeGatewayOptions {
  documents?: MemoryOfficeDocumentSeed[];
  /** Artificial latency in ms (default 0). Useful for spinner demos. */
  latencyMs?: number;
}

export interface MemoryOfficeGateway extends OfficeGateway {
  /** Current documents (live array; do not mutate directly). */
  readonly documents: OfficeDocumentMeta[];
  /** Add or replace a document from the outside, as another user would. */
  put(seed: MemoryOfficeDocumentSeed): OfficeDocumentMeta;
}

let memoryDocCounter = 0;

function memoryDocId(): string {
  return `mem-doc-${++memoryDocCounter}`;
}

async function memoryLatency(ms: number): Promise<void> {
  if (ms > 0) await new Promise((r) => setTimeout(r, ms));
}

async function toBytes(
  value: ArrayBuffer | Uint8Array | string | undefined,
): Promise<Uint8Array> {
  if (value === undefined) return new Uint8Array(0);
  if (typeof value === "string") return new TextEncoder().encode(value);
  if (value instanceof Uint8Array) return value;
  return new Uint8Array(value);
}

/**
 * In-memory gateway for demos, tests and offline prototypes. Implements the
 * same contract as real gateways: list, open (fresh copy every time), save
 * (creates on first write of a new document) and remove.
 */
export function createMemoryOfficeGateway(
  options: MemoryOfficeGatewayOptions = {},
): MemoryOfficeGateway {
  const latency = options.latencyMs ?? 0;
  const documents: OfficeDocumentMeta[] = [];
  const bodies = new Map<string, Uint8Array>();

  for (const seed of options.documents ?? []) {
    const meta: OfficeDocumentMeta = {
      id: seed.id ?? memoryDocId(),
      name: seed.name,
      owner: seed.owner,
    };
    documents.push(meta);
    void toBytes(seed.bytes).then((bytes) => {
      bodies.set(meta.id, bytes);
      meta.size = bytes.byteLength;
      meta.modifiedAt = Date.now();
    });
  }

  return {
    documents,
    async list() {
      await memoryLatency(latency);
      return documents
        .slice()
        .sort((a, b) => (b.modifiedAt ?? 0) - (a.modifiedAt ?? 0));
    },
    async open(id) {
      await memoryLatency(latency);
      const meta = documents.find((d) => d.id === id);
      const bytes = bodies.get(id);
      if (!meta || !bytes) return null;
      // A fresh copy: the editor must not be able to mutate stored bytes.
      return { name: meta.name, bytes: bytes.slice().buffer as ArrayBuffer };
    },
    async save(target, file) {
      await memoryLatency(latency);
      const bytes = new Uint8Array(await file.arrayBuffer());
      let meta = target.id
        ? documents.find((d) => d.id === target.id)
        : undefined;
      if (!meta) {
        meta = { id: memoryDocId(), name: target.name };
        documents.unshift(meta);
      }
      meta.name = target.name;
      meta.size = bytes.byteLength;
      meta.modifiedAt = Date.now();
      bodies.set(meta.id, bytes);
      return { ...meta };
    },
    async remove(id) {
      await memoryLatency(latency);
      const index = documents.findIndex((d) => d.id === id);
      if (index >= 0) documents.splice(index, 1);
      bodies.delete(id);
    },
    put(seed) {
      const existing = seed.id
        ? documents.find((d) => d.id === seed.id)
        : undefined;
      if (existing) {
        existing.name = seed.name;
        existing.owner = seed.owner;
        void toBytes(seed.bytes).then((bytes) => {
          bodies.set(existing.id, bytes);
          existing.size = bytes.byteLength;
          existing.modifiedAt = Date.now();
        });
        return { ...existing };
      }
      const meta: OfficeDocumentMeta = {
        id: seed.id ?? memoryDocId(),
        name: seed.name,
        owner: seed.owner,
      };
      documents.unshift(meta);
      void toBytes(seed.bytes).then((bytes) => {
        bodies.set(meta.id, bytes);
        meta.size = bytes.byteLength;
        meta.modifiedAt = Date.now();
      });
      return { ...meta };
    },
  };
}