import type { Child, PropValue } from "ignajs";
import type { ButtonSize, ButtonVariant } from "./button.ts";
import type { IconName } from "./icon.ts";

export type DataTableSize = "sm" | "default" | "lg";
export type DataTableMode = "virtual" | "pagination";
export type DataTableEditMode = "inline" | "dialog";
export type DataTableSelect = "single" | "multiple" | false;
export type SortDir = "asc" | "desc";
export type FilterType = "text" | "number" | "date" | "select";

/** Semantic column type: drives the inline editor, the derived filter widget,
 * value normalization on save and read-mode display formatting. */
export type DataTableColumnType =
  | "text"
  | "number"
  | "decimal"
  | "money"
  | "date"
  | "datetime"
  | "select"
  | "combobox"
  | "boolean";

/** Display preset for date/datetime columns (omitted = raw stored value). */
export type DataTableDateFormat = "short" | "medium" | "long" | "full";

export interface DataTableFilterOption {
  value: string;
  label: string;
}

/** Semantic per-cell style. Applied to the <td> in the UI and mapped to real
 * Excel fills/fonts when exporting XLSX, so table and file stay in sync. */
export interface DataTableCellStyle {
  /** Cell background, e.g. "#fecaca" or "FFCACA". */
  background?: string;
  /** Text color, same formats as `background`. */
  color?: string;
  bold?: boolean;
  italic?: boolean;
}

/** Semantic per-row style. Applied to every cell of the row in the UI
 * (row-level; not forwarded to XLSX export). */
export interface DataTableRowStyle {
  background?: string;
  color?: string;
  bold?: boolean;
  italic?: boolean;
}

export interface DataTableColumn<Row = Record<string, unknown>> {
  key: string;
  header: Child;
  cell?: (row: Row) => Child;
  /** Per-cell semantic style (background/color/bold/italic). Evaluated per
   * rendered row; cheap pure functions recommended. */
  cellStyle?: (row: Row, value: unknown) => DataTableCellStyle | undefined;
  /** Extra CSS class for the <td>, e.g. your own stylesheet hooks. */
  cellClass?: (row: Row, value: unknown) => string | undefined;
  align?: "left" | "center" | "right";
  width?: number;
  minWidth?: number;
  sortable?: boolean;
  sortValue?: (row: Row) => unknown;
  /** Semantic column type: drives the inline editor, the derived filter widget,
   * value normalization on save and read-mode display formatting. */
  type?: DataTableColumnType;
  /** Inline editing gate. Effective when the table sets `editable` and this is
   * not `false`. Default true. */
  editable?: boolean;
  /** Editor/filter options for select/combobox/boolean columns. When omitted on
   * select/combobox, the unique column values are derived from the rows.
   * A function keeps options reactive (e.g. server-provided facets). */
  options?: DataTableFilterOption[] | (() => DataTableFilterOption[]);
  /** Initial value used when the `+` draft row is opened. A getter is
   * evaluated once at that moment (e.g. `() => today()`), so it can read
   * reactive state without overwriting later edits. Normalized by column type;
   * ignored for existing rows. */
  defaultValue?: PropValue<unknown>;
  /** Allow typing a new value in the combobox inline editor. */
  creatable?: boolean;
  /** Custom label for the combobox create row. */
  createLabel?: (value: string) => string;
  /** ISO 4217 currency code for money columns (omitted = locale default). */
  currency?: string;
  /** Maximum fraction digits for number/decimal/money display. */
  precision?: number;
  /** Display preset for date/datetime columns (omitted = raw stored value). */
  format?: DataTableDateFormat;
  /** Explicit legacy filter, or `false` to opt out of the type-derived filter. */
  filter?: FilterType | { type: FilterType; options?: DataTableFilterOption[] } | false;
  filterOptions?: DataTableFilterOption[];
  /** Order of this field in the edit dialog. Omitted = position of the
   * column in the array. Only used when editMode is "dialog". */
  dialogOrder?: number;
  /** Hide the column from the table. The column still participates in the
   * edit draft and, when `editMode` is "dialog", it is rendered as a field
   * in the edit dialog. Default false. */
  hide?: boolean;
  pinned?: "left" | "right" | false;
  class?: string;
}

export interface DataTableSort {
  key: string;
  dir: SortDir;
}

export interface DataTableFilter {
  type: FilterType;
  value: string;
  value2?: string;
  /** Selected values for multi-value (superfilter) columns; when non-empty the
   * filter matches exact option values instead of `value` contains. */
  values?: string[];
}

/** Payload emitted by `onFilterChange` when the global or a column filter changes. */
export interface DataTableFilterChange<Row = Record<string, unknown>> {
  /** Current text of the global filter box. */
  global: string;
  /** Active per-column filters (key -> filter). */
  columns: Record<string, DataTableFilter>;
  /** Rows passing all filters, in the current sort order. Same object references as `rows`. */
  rows: Row[];
  /** Original indexes (in the source `rows` array) of those rows. */
  rowIndexes: number[];
}

/** Payload emitted by `onSortChange` when sorting changes (header click, context menu, reset). */
export interface DataTableSortChange<Row = Record<string, unknown>> {
  /** Current sort state (multi-column order with Shift+click). */
  sorts: DataTableSort[];
  /** Rows passing all filters, in this sort order. Same object references as `rows`. */
  rows: Row[];
  /** Original indexes (in the source `rows` array) of those rows. */
  rowIndexes: number[];
}

/** One row changed by a range (batch) edit. */
export interface DataTableBatchChange {
  /** Row key from `rowKey`, or the row index when no `rowKey` is set. */
  rowId: string | number;
  /** Index of the row in the original `rows` array. */
  rowIndex: number;
  /** Raw cell value before the edit. */
  oldValue: unknown;
  /** Normalized value applied to the row (same for every row in the range). */
  newValue: unknown;
}

/** Payload emitted by `onBatchEdit`: a single column set to one value over a cell range. */
export interface DataTableBatchEdit {
  /** Column key being edited. */
  colKey: string;
  /** One entry per row in the edited range, in range order. */
  rows: DataTableBatchChange[];
}

export interface DataTableRange {
  /** First row of the range (leaf index). */
  r1: number;
  /** First column of the range (visible column index). */
  c1: number;
  /** Last row of the range (leaf index). */
  r2: number;
  /** Last column of the range (visible column index). */
  c2: number;
}

export interface DataTableCellRef<Row = Record<string, unknown>> {
  row: Row;
  /** Index of the row in the original `rows` array. */
  rowIndex: number;
  key: string;
  value: unknown;
}

export interface DataTableSelection<Row = Record<string, unknown>> {
  /** Unique rows touched by the selection (checkboxes and cell range). */
  rows: Row[];
  rowIndexes: number[];
  /** One entry per selected cell, with the raw value. */
  cells: DataTableCellRef<Row>[];
  /** Keys of the selected columns. */
  columns: string[];
  /** Cell range in leaf-row / visible-column indexes, if any. */
  range: DataTableRange | null;
  count: number;
}

/** Context passed to custom DataTable actions (`actions` prop). */
export interface DataTableActionContext<Row = Record<string, unknown>> {
  /** Currently selected rows (checkboxes and/or cell range). */
  rows: Row[];
  /** Original indexes of `rows` in the source array. */
  rowIndexes: number[];
  /** Full selection descriptor (rows, cells, columns, range, count). */
  selection: DataTableSelection<Row>;
  /** Rows passing the current filters, in the current sort order. */
  filteredRows: Row[];
  /** Every source row. */
  allRows: Row[];
  /** Clears checkbox and cell selection. */
  clearSelection: () => void;
}

/** A custom button rendered in the DataTable actions bar. */
export interface DataTableAction<Row = Record<string, unknown>> {
  /** Accessible name and tooltip; also the visible text when no `icon`/`text` is set. */
  label: string | (() => string);
  /** Built-in icon name or custom icon Child. Without `text`, renders an icon-only button with tooltip. */
  icon?: IconName | Child;
  /** Visible button text. Defaults to `label` for text buttons; omit with `icon` for icon-only. */
  text?: Child;
  /** Called on click with the current selection/rows context. */
  onClick?: (context: DataTableActionContext<Row>) => void;
  /** Button variant. Defaults to "ghost" for icon-only buttons, "default" for text buttons. */
  variant?: ButtonVariant;
  /** Button size. Icon-only buttons default to "icon". */
  size?: ButtonSize;
  /** Red danger styling. */
  danger?: boolean;
  /** Disable the button statically or from the current context. */
  disabled?: boolean | ((context: DataTableActionContext<Row>) => boolean);
  /** Hide the button statically or from the current context. Default true. */
  visible?: boolean | ((context: DataTableActionContext<Row>) => boolean);
  /** Extra CSS class for the button. */
  class?: string;
}

/** Configuration for the edit dialog opened when `editMode` is "dialog". */
export interface DataTableDialogConfig<Row = Record<string, unknown>> {
  /** Title of the dialog. A function receives the row being edited
   * (null for new). Default: "Edit" / "New". */
  title?: Child | ((row: Row | null) => Child);
  /** Description shown under the title. */
  description?: Child | ((row: Row | null) => Child);
  /** Panel width (number in px or any CSS width). */
  width?: number | string;
  /** Render a custom control for a column instead of the type-derived
   * editor. Return false to fall back to the default editor. */
  field?: (
    col: DataTableColumn<Row>,
    value: unknown,
    write: (v: unknown) => void,
  ) => Child | false;
  /** Called when the user cancels/closes the dialog. */
  onCancel?: () => void;
}

/** Configuration for the read-only view window opened by the magnifier action
 * when `viewable` is true. */
export interface DataTableViewConfig<Row = Record<string, unknown>> {
  /** Title of the window. A function receives the row being viewed.
   * Default: "View". */
  title?: Child | ((row: Row) => Child);
  /** Initial window width in px. Default 560. */
  width?: number;
  /** Initial window height in px. Default 420. */
  height?: number;
}

export interface DataTableProps<Row = Record<string, unknown>> {
  columns: DataTableColumn<Row>[];
  rows: Row[] | (() => Row[]);
  /** Per-row semantic style, applied to every cell of the row. Evaluated per
   * rendered row; `cellStyle` wins on conflicts. UI only (not exported). */
  rowStyle?: (row: Row) => DataTableRowStyle | undefined;
  /** Extra CSS class for the <tr>, e.g. your own stylesheet hooks. UI only. */
  rowClass?: (row: Row) => string | undefined;
  /** Enables native drag-and-drop row reordering on flat rows. */
  rowDraggable?: boolean;
  /** Called when a row is dropped at a new position (source row indexes). */
  onRowReorder?: (fromIndex: number, toIndex: number) => void;
  rowKey?: (row: Row, index: number) => string | number;
  size?: DataTableSize;
  mode?: DataTableMode;
  /** Viewport height in px (virtual mode). Default 420. */
  height?: number | string;
  pageSize?: number;
  /** Filtering and sorting are server-driven: rows arrive already filtered,
   * sorted and paged. Search/filters only emit callbacks and are not applied
   * locally. Default false. */
  server?: boolean;
  /** Debounce in ms for the global search when `server` is true. Default 250. */
  filterDebounceMs?: number;
  /** Controlled current page (server mode). */
  page?: PropValue<number>;
  /** Controlled total page count (server mode). */
  pageCount?: PropValue<number>;
  /** Called when the user requests another page. */
  onPageChange?: (page: number) => void;
  /** Column keys pinned to the left. Columns may also set `pinned`. */
  pin?: string[];
  /** Scale columns to fill the available width. Default true. */
  autofit?: boolean;
  /** Checkbox selection column: single, multiple, or false. Default false. */
  select?: DataTableSelect;
  /** Enable inline row editing across columns (master switch). Default false. */
  editable?: boolean;
  /** How the +/pencil actions edit rows. "inline" (default) opens the
   * draft row; "dialog" opens a form dialog with one full-width Field per
   * column. */
  editMode?: DataTableEditMode;
  /** Optional dialog configuration for editMode "dialog". */
  editDialog?: DataTableDialogConfig<Row>;
  /** Master switch for the read-only view action: selecting exactly one row
   * shows a magnifier button that opens a Winbox with every column (including
   * `hide: true`), wrapping long values instead of truncating them.
   * Default false. */
  viewable?: boolean;
  /** Optional Winbox configuration for the view action. */
  viewDialog?: DataTableViewConfig<Row>;
  /** Per-row predicate deciding which rows can be edited inline. Omitted:
   * every row can be edited. UI-only gate; enforce the same rule on the
   * server before persisting changes. */
  rowEditable?: (row: Row) => boolean;
  /** Derive column filters from `type` (master switch). Default true. */
  filters?: boolean;
  /** Master-detail rows (master switch): adds a leading chevron column and
   * renders `expandedContent(row)` inline below expanded rows. Default false. */
  expandable?: boolean;
  /** Per-row predicate deciding which rows show the expand chevron. Omitted =
   * every row can expand. Only used when `expandable` is true. */
  canExpand?: (row: Row) => boolean;
  /** Content rendered in the expansion row below an expanded row (typically a
   * nested DataTable). Built once per expanded row and kept alive while the
   * parent re-renders; disposed on collapse. Required for `expandable`. */
  expandedContent?: (row: Row) => Child;
  /** Allow several rows expanded at the same time. Default false (accordion). */
  expandMultiple?: boolean;
  /** Title shown centered in the actions bar. */
  title?: Child;
  /** Custom buttons appended to the actions bar. Use action descriptors
   * (`{ label, icon?, onClick: (ctx) => … }`) for context-aware buttons
   * (selected rows, indexes, full selection, filtered/all rows), or pass raw
   * `Child` buttons/nodes to render as-is. */
  actions?: (DataTableAction<Row> | Child)[] | Child;
  /** Emitted when an inline edit is committed. `original` is null for a new row
   * created from the "+" action, otherwise the untouched source row. */
  onSave?: (row: Row, original: Row | null) => void;
  /** Emitted when a single-column range edit (batch edit) is committed: the
   * column is set to one value across the selected rows. */
  onBatchEdit?: (change: DataTableBatchEdit) => void;
  /** Excel-like cell range selection. Default true. */
  cellSelection?: boolean;
  /** Restrict the global filter to one key; otherwise all visible columns. */
  filterKey?: string;
  filterPlaceholder?: string;
  groupBy?: string[];
  stickyHeader?: boolean;
  empty?: Child;
  loading?: boolean | (() => boolean);
  onSelectionChange?: (selection: DataTableSelection<Row>) => void;
  onRowAction?: (row: Row) => void;
  onAdd?: () => void;
  onEdit?: (row: Row, rowIndex: number) => void;
  onDelete?: (rows: Row[], rowIndexes: number[]) => void;
  /** Called when duplicate/copy action is triggered for a single selected cell. */
  onDuplicate?: (value: unknown, row: Row, colKey: string) => void;
  /** Fires when the global or a column filter changes (includes filtered rows). */
  onFilterChange?: (state: DataTableFilterChange<Row>) => void;
  /** Fires when sorting changes (includes rows in the current sort order). */
  onSortChange?: (state: DataTableSortChange<Row>) => void;
  class?: PropValue<string>;
  [key: string]: unknown;
}
