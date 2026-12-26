import { effect, h, signal } from "ignajs";
import type { PropValue } from "ignajs";
import { mount } from "@p10node/office-engine/embed";
import type { MountOptions, MountedViewer } from "@p10node/office-engine/embed";
import type {
  CollabOptions,
  CommentOptions,
  FontSource,
  Locale,
  StringsOverride,
} from "@p10node/office-engine";
import { readProp } from "../core/props.ts";
import { cn } from "../core/cn.ts";
import { t } from "../lang/index.ts";
import { onCleanup } from "../primitives/dom.ts";
import "./office-lang.ts";
import type { OfficeDocumentMeta, OfficeGateway } from "./office-model.ts";

/**
 * `Office` — online Excel (XLSX) and Word (DOCX) editing, Office-365 style.
 *
 * The document editing itself is powered by `@p10node/office-engine` (a peer
 * of this app: DOCX/XLSX/PPTX in and out, 540+ spreadsheet functions, real
 * format round-trips). This component wires it to an app shell:
 *
 * - `gateway`: where documents are listed/opened/saved (see `OfficeGateway`
 *   in `office-model.ts`; `createMemoryOfficeGateway` for demos).
 * - `documentId`: the document in view; changing it loads the new bytes.
 * - `src`: or skip the gateway entirely and pass bytes/URL directly.
 * - `onSave`: override the save path (the gateway default persists through it).
 * - `theme`: "light" | "dark" | "auto"; by default follows the page's
 *   `.dark` class so the editor chrome matches the site theme.
 * - `collab`: real-time collaboration options (transport/room/user).
 */
export interface OfficeProps {
  /** Document storage: list, open and save. Omit when using `src` directly. */
  gateway?: PropValue<OfficeGateway | undefined>;
  /** Document in view; changing it opens the new bytes through the gateway. */
  documentId?: PropValue<string | null>;
  /** Reports the document the user is editing (null when none is open). */
  onDocumentChange?: (meta: OfficeDocumentMeta | null) => void;
  /** Direct source (bytes, File, Blob, URL string…); wins over the gateway. */
  src?: PropValue<MountOptions["src"]>;
  /** Display name; its extension tells the format. */
  name?: PropValue<string>;
  /** Start in edit mode (default true). */
  editable?: PropValue<boolean>;
  /** Override saving (default: persist through `gateway`). */
  onSave?: (file: Blob, name: string) => void | Promise<void>;
  /** Fires when the document gets / loses unsaved changes. */
  onDirtyChange?: (dirty: boolean) => void;
  /** Fires on open/save errors (also console.error'd when omitted). */
  onError?: (error: Error) => void;
  /** File → Rename: called with the new name (extension included). */
  onRename?: (name: string) => void;
  /** Adds File → Close to the engine menu. */
  onClose?: () => void;
  /** Editor chrome scheme; default follows the page's `.dark` class. */
  theme?: PropValue<"light" | "dark" | "auto">;
  /** BCP 47 tag for number/date display and typed input ("es-ES" reads 1,5). */
  locale?: PropValue<Locale>;
  /** UI text overrides, key by key (engine `Strings` shape). */
  strings?: PropValue<StringsOverride>;
  /** Document comments (stored in the file); false hides them. */
  comments?: PropValue<CommentOptions | false>;
  /** Font files the engine needs to lay out documents exactly. */
  fonts?: PropValue<readonly FontSource[]>;
  /** Real-time collaboration (same room + base document for every user). */
  collab?: PropValue<CollabOptions>;
  /** Hide the engine's top bar (name, status) — draw your own from `controller`. */
  toolbar?: PropValue<boolean>;
  /** Show the Edit/View toggle (default true). */
  allowEdit?: PropValue<boolean>;
  /** Show Save/Download and enable Ctrl+S (default true). */
  allowSave?: PropValue<boolean>;
  /** Show the File menu (new, open, save as…, print…) (default true). */
  fileMenu?: PropValue<boolean>;
  /** Stretch to fill the parent (parent must constrain the height). */
  fill?: PropValue<boolean>;
  class?: PropValue<string>;
  style?: PropValue<string>;
  /** The mounted viewer (controller, update, destroy) once ready. */
  onReady?: (viewer: MountedViewer) => void;
}

/** Live read of the page's `.dark` class; cleaned up when `el` unmounts. */
function usePageDark(el: HTMLElement): () => boolean {
  const dark = signal(
    typeof document !== "undefined" &&
      document.documentElement.classList.contains("dark"),
  );
  if (typeof MutationObserver !== "undefined") {
    const observer = new MutationObserver(() =>
      dark(document.documentElement.classList.contains("dark")),
    );
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    onCleanup(el, () => observer.disconnect());
  }
  return dark;
}

export function Office(props: OfficeProps = {}): HTMLElement {
  const el = h("div", {
    class: () =>
      cn(
        "ig-office",
        readProp(props.fill, false) && "ig-office--fill",
        readProp(props.class, undefined),
      ),
    style: () => readProp(props.style, undefined) ?? undefined,
    "aria-label": t("ig.office.app"),
  }) as HTMLElement;

  const isDark = usePageDark(el);

  let viewer: MountedViewer | null = null;
  /** Last known stored identity of the open document (id may appear on save). */
  let current: { id: string | null; name: string | null } = {
    id: readProp(props.documentId, null) ?? null,
    name: readProp(props.name, null) ?? null,
  };
  let openToken = 0;

  const reportError = (error: Error) => {
    if (props.onError) props.onError(error);
    else console.error("[Office]", error);
  };

  /** Persist through the gateway, remembering the id a new document got. */
  const saveThroughGateway = async (file: Blob, name: string) => {
    const gateway = readProp(props.gateway, undefined);
    if (!gateway) throw new Error("Office: no gateway or onSave handler");
    const meta = await gateway.save({ id: current.id, name }, file);
    current = { id: meta.id, name: meta.name };
    props.onDocumentChange?.(meta);
  };

  effect(() => {
    // Touch the reactive props so this effect re-runs when they change.
    const src = readProp(props.src, undefined);
    const documentId = readProp(props.documentId, null) ?? null;
    const name = readProp(props.name, undefined) ?? undefined;
    const theme = readProp(props.theme, undefined);
    const locale = readProp(props.locale, undefined);
    const editable = readProp(props.editable, true);
    const toolbar = readProp(props.toolbar, undefined);
    const allowEdit = readProp(props.allowEdit, undefined);
    const allowSave = readProp(props.allowSave, undefined);
    const fileMenu = readProp(props.fileMenu, undefined);
    const comments = readProp(props.comments, undefined);
    const fonts = readProp(props.fonts, undefined);
    const collab = readProp(props.collab, undefined);
    const strings = readProp(props.strings, undefined);

    const options: MountOptions = {
      src: src ?? null,
      name,
      editable,
      theme: theme ?? (isDark() ? "dark" : "light"),
      locale,
      strings,
      comments,
      fonts,
      collab,
      toolbar,
      allowEdit,
      allowSave,
      fileMenu,
      onSave: (file: Blob, savedName: string) => {
        if (props.onSave) return props.onSave(file, savedName);
        const gateway = readProp(props.gateway, undefined);
        if (!gateway) return undefined; // engine falls back to download
        return saveThroughGateway(file, savedName);
      },
      onDirtyChange: (dirty: boolean) => props.onDirtyChange?.(dirty),
      onError: reportError,
      onRename: (next: string) => {
        current = { ...current, name: next };
        props.onRename?.(next);
      },
      onClose: () => props.onClose?.(),
    };

    if (!viewer) {
      viewer = mount(el, options);
      props.onReady?.(viewer);
    } else {
      viewer.update(options);
    }

    // Gateway-driven open: whenever the requested document changes.
    if (documentId !== current.id && documentId !== null) {
      current = { id: documentId, name: current.name };
      const token = ++openToken;
      const gateway = readProp(props.gateway, undefined);
      void gateway
        ?.open(documentId)
        .then((content) => {
          if (token !== openToken || !viewer) return; // superseded
          if (!content) {
            reportError(new Error(`Office: document "${documentId}" not found`));
            return;
          }
          current = { id: documentId, name: content.name };
          viewer.update({
            src: content.bytes,
            name: content.name,
            collab,
          });
          props.onDocumentChange?.({
            id: documentId,
            name: content.name,
          });
        })
        .catch(reportError);
    }
  });

  onCleanup(el, () => {
    viewer?.destroy();
    viewer = null;
  });

  return el;
}