---
name: ignaui
description: Build UI with ignaUI, a self-styling ignaJS component library. Use when writing code with ignaui components, theming tokens, or the docs gallery.
---

# ignaUI

Self-styling components for ignaJS. No Tailwind, no CSS-in-JS: semantic
`ig-*` classes hide behind plain functions that return DOM nodes.

Read when a prop is not listed here: `src/index.ts` (exports),
`src/components/<name>.ts` (full props), `docs/components/<name>.ts` (live usage).

## Import

```ts
import "ignaui/theme.css";      // tokens (:root + .dark)
import "ignaui/components.css"; // component styles
import "ignaui/layout.css";     // optional Tailwind-like utilities
import { Button, Dialog, toast, Toaster } from "ignaui";
```

In this repo: `import { ... } from "../src/index.ts"` (see `docs/main.ts`).
Peer dependency: `ignajs`.

## Mental model

```ts
Component(props?, ...children) → Element
```

- Content is passed positionally after the props object: `Button({ variant: "error" }, "Delete")`, `Popover({ trigger }, content)`. Components with dual mode (`Button`, `Card`, `Field`, `Form`…) also accept content as the first argument when there are no props — `Button("Save")`, `Card(p("Hi"))`.
- Children: strings, Elements, arrays, `null`, nested arrays.
- Reactive props: pass the signal/getter, not its value: `value: name`,
  `disabled: () => busy()`. `value: name()` freezes the value.
- Controlled state: getter + callback (`value`/`onValueChange`,
  `checked`/`onCheckedChange`, `open`/`onOpenChange`). The callback always mirrors
  the prop name: `prop` → `onPropChange`; user actions use `onSelect`/`onClick`.
  A plain value is an uncontrolled seed (internal state).
- Boolean props on root components accept `PropValue<boolean>`; the same
  field inside item objects is a plain `boolean`.
- Selection mode is `multiple?: boolean` (default false); single/multiple
  `value` and `onValueChange` types narrow accordingly (discriminated unions).
- DOM events/attrs pass through: `onclick`, `oninput`, `type`, `id`, `style`,
  `"aria-label"`.
- `class` merges with the internal classes (string or getter).
- Content is passed positionally after the props object (`Comp({ ...props }, CONTENT)`). Anchor elements use `trigger`.
- Size scale is canonical `sm | default | lg` (omit `default`). Exceptions: `Button` also accepts `icon`; `Knob.size` is a number (px).
- Do not re-declare native HTML attrs that are only forwarded via `...rest`. Type only props the component consumes/normalizes (state, slots, variants, callbacks, a11y transforms).
- Mount once and let getters update: `mount(() => App(), "#app")`. Do not
  rebuild the tree on every change.
- Overlays (`Dialog`, `Drawer`, `Popover`, menus, `Tooltip`, toasts) portal to
  `<body>`; create them anywhere.
- No icon set: use inline `h("svg", …)`, text glyphs, or built-in Alert icons.

## Components

### Forms & basics

- `Button({variant, size, ...nativeButtonAttrs}, label)` — variant: `default
  secondary info success warning error outline ghost link`; size: `sm | default | lg | icon`
  (omit or `default` for standard; `icon` is square icon-only). Native attrs like `disabled`, `type`, `onclick` pass through `...rest`.
- `Input({type, value, invalid, size: "sm"|"default"|"lg", icon?, passwordToggle?, ...attrs})`, `Textarea({rows, value, invalid})`,
  `Label({htmlFor})`. `invalid` is for standalone controls; inside a `Field`,
  the error belongs to `Field({ error })` — don't pass both.
- `Field({label, description, error, required, float, orientation}, control)` —
  label, id, aria-describedby/invalid/required and floating label are wired
  automatically. `error` is the single source of truth for the invalid state
  (message + aria-invalid + styling); accepts a getter for signal-driven
  validation.
- `FieldGroup({legend?, columns: 1|2|3 | (() => 1|2|3), class}, fields…)` —
  stacks fields vertically or lays them out in 2/3 columns; columns collapse to
  one below 40rem. With `legend` renders a semantic `<fieldset><legend>` group.
- `Form({title, description, actions, onsubmit}, fields…)`.
- `Checkbox({checked, onCheckedChange, indeterminate, disabled})`,
  `Switch({checked, onCheckedChange})`,
  `RadioGroup({items: [{value, label}], value, onValueChange})`.
- `Toggle({checked, onCheckedChange, variant, size}, child)` — size: `sm | default | lg` (omit for standard). For joined single/multiple groups use `ToggleGroup({items: [{value, label?, disabled?, ariaLabel?, tooltip?}], multiple?: boolean, value, onValueChange, variant?, size?, disabled?, itemClass?})` — controlled `value` is `string | null` (single, emits `""` on deselect) or `string[]` (multiple); arrow keys move roving focus, disabled items are skipped.
- `Select({items: [{value, label, icon?, disabled?}], value, onValueChange, placeholder, multiple?})` — a
  custom listbox, not a native `<select>`. `icon` renders an optional leading visual (e.g. a color dot) before the option label.
- `Combobox({items, value, onValueChange, creatable, onCreate, onDelete})` — values created with `creatable` get a delete button that calls `onDelete(value)` and clears/removes the selection when needed.
- `Slider({value, onValueChange, min, max, step, orientation})`,
  `Progress({value: number|null, max})`.
- `FileUpload({url?, accept, multiple, maxSize, onFilesChange, onUpload, size?, label?, hint?, hideList?})` — `size: "sm"|"default"|"lg"` makes the dropzone match Input/Button heights (input surface, single-line label + truncated hint) for form rows; omit for the standard dashed dropzone. The whole component accepts file drops; while dragging over it, a glow Aura wraps the zone as feedback.
- `FileList({files, variant?: "rows"|"chips", size?, removable?, onRemove?, onDownload?})` — attachment/upload list on the shared file chip; `size` matches Input/Button (`sm` compact, `lg` roomier).
- `Import({accept?, sheet?, delimiter?, header?, trim?, ...FileUploadProps, onImport, onError})` — FileUpload wrapper that parses CSV/XLSX into `{headers, data, sheet?, sheets?}`; Excel errors and unknown cell types are omitted. Helpers: `parseCsv(text, opts)`, `parseXlsx(bytes, opts)`, `parseImportFile(file, opts)`.
- `InputOTP({length=6, value, onValueChange, mode: "numeric"|"alpha"|"alphanumeric", separatorAfter})`.
- `Badge({value, dot, max, showZero, variant, position}, child)` — count/dot indicator attached to another element.
- `Join({...attrs}, controls…)` + `Addon(content)` — joins inputs/buttons/addons into one strip with collapsed borders and radii.
- `Knob({value, onValueChange, min, max, step, size?, label?, disabled?})` — rotary numeric control (`size` is px).
- `Rating({value, onValueChange, max=5, clearable=true, size?, icon?, disabled?})` — star/icon rating.
- `ColorPicker({value, onValueChange, presets?, mode?: "full"|"palette", size?})` / `Color(...)` — color trigger + base panel; `mode: "palette"` renders only the preset grid; `size` scales trigger and popup panel.
- `Steps({items: [{label, description?, icon?, color?, disabled?}], value, onValueChange?, orientation})` — step progress indicator; passing `onValueChange` makes enabled steps clickable.
- `SpeedDial({actions: [{icon, label, onClick?, disabled?}], icon?, open?, onOpenChange?, direction})` — floating quick actions.
- `ScrollTop({threshold=400})` — back-to-top FAB; appears past the threshold (window or containing scroller) and smooth-scrolls to top on click.
- `SplitButton({label, onClick?, items, variant, size, disabled?, side?, align?, sideOffset?})` — primary button + dropdown menu; the menu matches the button group width and follows its `size`.
- `Tag({variant}, label)` — status label (variants: `default secondary info success warning error outline`).
- `Icon({name, size?, strokeWidth?})` — inline SVG inheriting currentColor. Built-in set adapted from Lucide (ISC); `registerIcon(name, innerSvgMarkup, {fill?, viewBox?})` adds any other library's icons (Tabler, Phosphor, Heroicons, Material…), `iconNames()` lists them all (reactive). Size: px number or `"sm"|"default"|"lg"` (16/24/32).
- `Editor({value?, placeholder?, toolbar=true, sanitize=true, onValueChange, onInsertFile})` — lightweight rich-text surface (contenteditable + execCommand toolbar: bold/italic/underline/strike/lists/quote/code/link/image/clear). Paste and drag & drop are sanitized through a tag allowlist (`sanitizeHtml(html)` is exported for your own use); image files embed as data URIs unless `onInsertFile(file) => src` returns an upload URL. `value` seeds the surface (external getter changes apply while unfocused).
- `Emoji({onSelect, columns?, rows?})` / `EmojiPicker({trigger?, autoClose?, open?, onOpenChange?, side?, align?, ...EmojiProps})` — emoji grid over the 50 most common emojis with a fixed top row of most-frequently-used emojis (usage persisted in localStorage; `emojiData` exported as `string[]`). `Emoji` is the base panel (inline, Popover/Dialog); `EmojiPicker` is trigger + popup, closing after a pick unless `autoClose: false`. `onPick` is a deprecated alias of `onSelect`.
- `Kbd`, `Spinner({size, label})` (size: `sm | default | lg`), `Skeleton`,
  `Marker({variant: "default"|"border", icon}, …)` — inline note or bordered row,
  `Separator({orientation: "horizontal"|"vertical", decorative}, label?)` —
  divider with optional centered label (content passed positionally).

### Layout & data

- `Card({title, description, footer}, body…)`.
- `Alert({variant, style: "soft"|"outline", title, description, icon, time, accent})`.
- `Empty({icon, title, description, action, variant: "default"|"outline"})` — empty-state block (media + title + description + actions); title defaults to the i18n message, `null` hides it. Positional children render below the action row.
- `Aura({variant: "default"|"glow"|"dual"|"flash", size}, element)` — glow wrapper (size: `sm | default | lg`); `flash` hard-blinks the frame (rhythm via `--ig-aura-duration`, default 1s).
- `Avatar({src, alt, text, size})`, `AvatarGroup({"aria-label": "Team"}, Avatar(…), Avatar({alt: "", text: "+3"}))` — size: `sm | default | lg`;
- `Item({leading, title, subtitle, description, meta, icons, tags, trailing, unread, selected, disabled, interactive})` — composable row primitive (notifications, inbox, activity, file rows). `List` renders it internally.
- `Indicator({variant, size, pulse, label})` — status dot/label (online/success/warning/error/info/neutral; pulse for live state).
  `text` overrides the visible fallback, otherwise initials from `alt` are used.
- `AspectRatio({ratio=16/9}, child)`.
- `Table({columns: [{key, header, cell?, align}], rows, caption, empty})`.
- `DataTable({columns, rows, mode: "virtual"|"pagination", size: "sm"|"default"|"lg",
  height=420, pageSize=20, pin: ["name"], autofit=true,
  select: "single"|"multiple", cellSelection=true, groupBy, rowKey, title, empty?, loading?,
  actions?, expandable=false, canExpand?, expandedContent?, expandMultiple=false,
  editable=false, rowEditable?, onSave?, onBatchEdit?,
  viewable=false, viewDialog?,
  server=false, filterDebounceMs=250, page, pageCount, onPageChange,
  onSelectionChange, onRowAction, onFilterChange, onSortChange})` (alias `DataGrid`) — virtual scroll (default) or paginated
  leaf rows, fixed row heights, sticky header, Excel-like cell range
  selection (drag, arrows + Shift, Ctrl/Cmd+C, Ctrl/Cmd+Shift+C copies with
  column headers, Ctrl/Cmd+A), optional
  checkbox column, multilevel grouping, header filter popovers, column
  context menu (sort, pin, auto size per column / auto fit fills the table
  width, hide, move) and CSV/XLSX export. Status bar
  shows rows/range and numeric stats (Min/Max/Avg/Sum/Count) for selected
  ranges. Toolbar/filter/pagination controls follow table `size`.
  Local mode filters/sorts `rows` in memory. Server mode (`server: true`,
  usually `mode: "pagination"`) disables local filtering/sorting: search and
  column filters (debounced by `filterDebounceMs`) and sort only emit
  `onFilterChange`/`onSortChange`; control pages reactively with
  `page`, `pageCount`, `onPageChange` and pass the returned page as `rows`.
  `options` on a column also accepts a getter `() => [{value, label}]` for
  reactive server facets.
  Inline editing (`editable: true`) adds a draft `+` row, pencil actions for a
  selected row or same-column cell range (batch edit in the toolbar), and
  `onSave(row, original)` / `onBatchEdit(change)`. Columns opt out with
  `editable: false`; `rowEditable(row) => boolean` gates editing per row
  (omitted = every row; non-editable rows are skipped by range edits, and the
  draft row stays editable). A column can seed the new draft row with
  `defaultValue: value | (() => value)` (the getter runs once when `+` opens,
  then values are normalized by `type`; existing rows are never touched).
  Combobox columns accept `creatable: true` (plus optional `createLabel`) so
  `onSave` receives a newly typed value. Both are UI-only gates: enforce the
  same rule on the server before persisting.
  `editMode: "dialog"` swaps the inline draft row for a Dialog with one
  full-width floating-label `Field` per editable column (including columns with
  `hide: true`, which are hidden from the table but still edited and saved) and
  a fixed footer with Cancel/Save; `onSave(row, original)` keeps the same
  contract. `dialogOrder?: number` on a column reorders its field (omitted =
  columns array order). `editDialog?: { title?, description?, width?, field?(col,
  value, write), onCancel? }` configures the dialog (title/description can be a
  function receiving the edited row or null for new; `field` returns a custom
  control or false to use the type-derived editor). Batch range editing is
  disabled in dialog mode.
  `viewable: true` adds a magnifier action when exactly one row is selected
  (checkbox or single cell). It opens a non-blocking, resizable `Winbox` with
  every column in the original order, including `hide: true` columns (marked
  with a Hidden badge), reusing the column's `cell` renderer and type
  formatting; long values wrap in full instead of truncating.
  `viewDialog?: { title?: Child | ((row) => Child), width?, height? }`
  configures the window (default title "View", 560×420).
  Call `DataTable()` **once** during component construction. Never call it
  inside a reactive child getter/computed or a conditional `() => ...` that
  re-runs on state changes: the table creates effects and initializes local
  viewport/column signals, so rebuilding it in a reactive getter can trigger
  an endless render loop that freezes the browser tab. For conditional views,
  build it once and toggle `hidden`/`style`, or mount it in a stable child
  component; update through reactive props/getters (`rows: () => ...`,
  `loading: () => ...`, `onFilterChange`, `onSortChange`) instead of
  re-calling `DataTable()`. Do not feed `onFilterChange`/`onSortChange`
  output back into the same table's `rows` in local mode (use a separate
  signal for external consumers such as charts); in server mode use
  `global`/`columns`/`sorts` to refetch and pass the returned page as `rows`.
  `title` renders centered in the actions bar. `actions` appends custom buttons
  to the actions bar: descriptor objects `{ label, icon?, text?, onClick?(ctx),
  variant?, size?, danger?, disabled?, visible?, class? }` receive
  `ctx = { rows, rowIndexes, selection, filteredRows, allRows, clearSelection }`
  (selected rows, source indexes, full selection, filtered/sorted rows, all
  rows); `icon`-only descriptors render tooltip icon buttons, and raw `Child`
  entries render as-is. `visible`/`disabled` accept booleans or `(ctx) => boolean`.
  Master-detail:
  `expandable` adds a chevron column and renders `expandedContent(row)` below
  an expanded row (lazy, kept mounted while expanded); `canExpand(row)` gates
  per row, `expandMultiple` allows several open rows (default accordion).
  The detail is any `Child` — typically another `DataTable` with its own
  columns/selection/editing, so nesting is unlimited (master → detail → …).
  `columns` take `header, cell, align, width, minWidth, sortable,
  sortValue, filter: "text"|"number"|"date"|"select", filterOptions,
  pinned: "left"|"right", hide (hides the column from the table; it still
  participates in the edit draft/dialog)`. Per-cell styling hooks:
  `cellStyle(row, value) => {background?, color?, bold?, italic?}` colors the
  whole <td> AND is forwarded to XLSX export as real Excel fills/fonts (use it
  when the color must survive into the file); `cellClass(row, value) => string`
  adds a CSS class to the <td> (UI only — classes are not readable by the XLSX
  writer). Use the `value` arg for single-cell rules (`(_r, v) => v === "x"`),
  `row` for cross-column rules; both are closures so they can look up other
  datasets (e.g. a Map built from another table). Table-level:
  `rowStyle(row) => {background?, color?, bold?, italic?}` styles every cell of
  the row (`cellStyle` wins on conflicts) and `rowClass(row) => string` adds a
  class to the <tr> (both UI only, not exported). Every
  pinned/header cell sticks on both axes, so pinned columns stay visible while
  scrolling horizontally. Export lives in the cell context menu (CSV/XLSX), not
  the header menu or toolbar.
- `buildXlsx({columns?, rows, sheetName?})` → `Uint8Array` of a real .xlsx
  (dependency-free OOXML writer); `downloadXlsx(filename, opts)` triggers the
  browser download. Rows can be objects (keyed by column key) or value arrays;
  numbers/booleans/Dates become typed cells.
- `Tabs({items: [{value, label, content, disabled?, closable?}], variant:
  "default"|"line"|"boxed", value, onValueChange, closable, onClose})`.
- `Accordion({items: [{value, title, content}], multiple?: boolean,
  collapsible, size: "sm"|"lg", value, onValueChange})`.
- `Collapsible({open, onOpenChange, trigger}, content)`.
- `Tree({items: [{id, label, children?, disabled?}], checkable, checked, onCheckedChange,
  selected, onSelect, expanded, onExpandedChange, searchable=true,
  searchPlaceholder, empty, draggable=false, onMove})` — nested collapsible tree
  with optional tri-state checkboxes (parent toggles leaf descendants; `checked` holds leaf
  ids in tree order), single selection (`selected`/`onSelect`) and a built-in
  quick search that filters, highlights matches, keeps ancestor paths and
  auto-expands them. Keyboard: arrows navigate/expand/collapse, Enter/Space
  select. `expanded` seeds or controls expanded node ids. `empty` defaults to
  i18n `noResults`. Drag & drop: `draggable: true` + `onMove(move)` applies
  the move (e.g. with `moveTreeItem`); `position` is "before"/"after"/
  "inside", and "inside" nests the item in the target node's children
  (targets with a `children` array accept it).
- `Breadcrumb({items: [{label, href}], separator, onNavigate})` — `onNavigate(item, index, event)` fires on navigable crumbs; call `event.preventDefault()` to handle SPA navigation yourself (modified clicks stay native),
  `Pagination({page, pageCount, onPageChange, siblings, size: "sm"|"lg"})`.
- `Resizable({first, second, orientation, defaultSize, min, max})`,
  `Carousel({slides, label, showControls, showDots})`.
- `Sidebar({items, header, footer, collapsed, onCollapsedChange, onSelect}, main)` — collapsible layout (`<aside>` + `<main>`); items are `{label, href?, icon?, active?, disabled?, badge?, onSelect?(event)}` (`items` also accepts a reactive getter). `onSelect(item, index, event)` fires for any enabled item after the item's own `onSelect(event)`; call `preventDefault()` on an item link to handle SPA navigation, and `active` sets `aria-current="page"`. `onCollapsedChange` reports the toggle.
  `Nav({start, center, end, sticky?})` — put any components in each slot; scroll-aware by default (sticky on; compacts once scrolled and shows a reading-progress line along the bottom edge).
  `NavigationMenu({items})`, `Menubar({menus})`.
- `Dock({items: [{label, icon, href?, onSelect?, disabled?, badge?, color?}], side?, fixed?, offset?, magnify?, baseSize?, maxSize?, range?, onSelect})` — macOS-style launcher with pointer magnification. `side: "bottom"|"top"|"left"|"right"` anchors it; `fixed: true` keeps it visible on scroll (viewport). Without `side` it's inline.
- `ScrollArea({orientation: "vertical"|"horizontal"|"both", ...attrs}, content…)` — scrollable viewport with a thin, theme-aware scrollbar; constrain its size via class/style (e.g. height).
- `Toolbar({group?, ...attrs}, ...children)` — horizontal flex row with wrapping and gap. `group: true` renders a nested cluster that wraps as a unit and inherits the toolbar gap; separate clusters with `Separator({orientation: "vertical", decorative: true})`. Forward `role="toolbar"` and `aria-label` yourself; rest attributes pass to the container.
- `Chart({type, data, x, y, band, line, height, tooltip, legend, zoom, animate, smooth, grid, stacked, horizontal, points?, colors?, formatY?, formatX?, onSelect?})` — canvas charts (line/area/bar/scatter/pie/donut). Multi-axis: `yAxis: "left"|"right"|"leftN"|"rightN"`. Plot bands: `band: {from,to,color,label?,axis?} | band[]`. Reference lines: `line: {value,axis?,color?,width?,label?,dash?} | line[]` (`axis` default `"left"`, or `"x"`).
- `Message({items, format?, live?, autoScroll?})` — conversation stack, always
  list-driven: each item is `{id?, kind?, align?, authorId?, showAvatar?, showHeader?,
  avatar?, header?, time?, variant?, edited?, deleted?, typing?, streaming?,
  highlighted?, reactions?, status?, onRetry?, actions?, footer?, reply?,
  content?, image?, linkPreview?, file?}` (every field accepts reactive values;
  `file` entries use `FileItem`, with `MessageFile` kept as an alias). A single
  message is items with one entry; mutating the array re-renders the stack.
  `kind: "system" | "divider"` renders centered notes / labelled rules inside
  the same list. `authorId` groups consecutive same-author/same-align bubbles
  (first shows avatar/header; override with `showAvatar`/`showHeader`).
  `status` adds `sending` and `failed`; `failed` + `onRetry` is clickable.
  `reactions` accepts plain children or `{emoji, count?, active?, onClick?, title?}`
  chips; `actions` is a hover/focus toolbar beside the bubble; `image` accepts
  an array for a square gallery; `linkPreview` renders a preview card.
  `typing`, `streaming`, `edited`, `deleted` and `highlighted` cover common
  chat states. `live` adds `role="log"`/`aria-live`; `autoScroll` keeps a
  scrollable Message pinned to the newest item.
- `Markdown({content})` — renders a small, safe Markdown subset (headings, paragraphs, emphasis, code, lists, quotes, links) as DOM nodes; raw HTML is shown as text. Reactive `content` getters re-render.
- `Code({language, lineNumbers?, copyable?, title?}, code)` — displays code with basic syntax highlighting (JS, TS, JSON, CSS, HTML). Zero dependencies; regex-based highlighting covers keywords, strings, numbers, comments. `language`: `"ts"|"js"|"javascript"|"typescript"|"json"|"css"|"html"|"xml"`. `lineNumbers: true` shows gutter. `copyable: true` adds copy button. `title` shows filename in header bar.
- `Spinner({variant: "typing"})` — three bouncing dots for chat typing rows (`role="status"`); `label` is aria-only in every variant.
- `Fab({direction?, visible?, label?, scrollTop?}, children?)` — circular floating arrow button primitive (ScrollTop is built on it). No position of its own; place it via class/styles. `scrollTop: true | number` switches to back-to-top mode; `ScrollTop({threshold=400})` is the ready-made variant of that mode (same threshold semantics, different prop name).
- `Trace({items: [{icon, title, description, status}]})`,
  `TraceCollapsible({open, defaultOpen, onOpenChange, icon, title, description, status}, detail)` — agent/console logs; status: `running | error | pending`.

### Overlays & feedback

- `Dialog({open, onOpenChange, title, description, footer, dismissible,
  showClose, fullwidth?, fullscreen?}, content)` — `Modal` is the
  non-dismissible variant.
- `ConfirmDialog({open, onOpenChange, title, description?, confirmLabel?,
  cancelLabel?, variant: "default" | "error", onConfirm, dismissible?})` —
  modal confirmation for destructive or irreversible actions; defaults to
  `variant: "error"` and translated button labels. Prefer it over browser
  `confirm()` or double-click-to-confirm buttons. `onConfirm` runs on confirm
  and the dialog closes via `onOpenChange(false)`.
- `Winbox({open, title, footer, defaultPosition, defaultSize, draggable,
  resizable, minimizable, maximizable, closable}, content)` — non-blocking
  floating window (no backdrop, focus trap or scroll lock), portaled to
  `<body>` and clamped so its title bar never leaves the viewport.
- `Drawer({side: "left"|"right"|"top"|"bottom", ...DialogProps})`, defaulting to left (the `Sheet` alias defaults to right).
- `Popover({trigger, open, onOpenChange, side, align}, content)` — `content` (positional) is the panel content.
- `Tooltip({trigger, side, delay}, content)` — `content` (positional) is the tooltip text, `trigger` is the anchor element.
- `HoverCard({trigger, side, align, delay}, content)` — `content` (positional) is the panel content, `trigger` is the anchor element.
- `DropdownMenu({trigger, items, side, align})`,
  `ContextMenu({trigger, items})`, `Menu({items, framed})` — `MenuEntry`:
  `{label, onSelect, shortcut, disabled, checked, separator, children}`.
- `Command({items, placeholder, onSelect, onCreate})` (⌘K palette),
  `CommandDialog({open, onOpenChange, ...})`.
- `toast({title, description, variant, style: "outline", action, duration,
  persistent}) → id`, `dismissToast(id)`; mount `Toaster({position:
  "bottom-right"})` once.
- `Calendar({value, onValueChange, view: "month" | "year", min, max,
  weekStartsOn, locale, time, size})`, `CalendarRange`, `DatePicker`,
  `DatePickerRange({presets, size})`. `size` (`sm | default | lg`) scales the
  calendar grid (and the DatePicker trigger). `time: true` adds an hour slider
  (0–23h, step 1h) below the grid; picked dates carry the hour.
  CalendarRange/DatePickerRange show one slider per endpoint. `view: "year"`
  (`Calendar` and `DatePicker`) renders `< Year >` with single chevrons
  stepping years and a 4×3 grid of month buttons; clicking a month emits
  `{ year, month }` (`month` 0–11) on `Calendar`, selects the 1st of that month
  at 00:00 on `DatePicker` (closing the panel), and fires
  `onMonthRange({ from, to })` (half-open: 1st 00:00 → next month 1st 00:00) on
  both. `value` still seeds the year/selected month, and `min`/`max` disable
  out-of-range months. `time` is ignored in year view. `weekStartsOn` defaults
  to 1 (Monday).

## Helpers & i18n

- `cn(...)`, `mergeClass(internal, user)`, `cva(base, {variants})` — class name
  and variant utilities used by the components, exported for custom ones.
- `toISO(date)` — formats a `Date` as `YYYY-MM-DD` (local time).
- `formatFileSize(bytes)` — human-readable byte size (`512 B`, `1.5 MB`).
- `locale()` / `locale("es")` — active locale signal (read/write).
- `addLang({ en: { key: "Value" }, es: { key: "Valor" } })` — register/merge
  dictionaries (multiple calls / JSON imports merge per locale).
- `t("key", vars?)` — returns a reactive getter `() => string` (fallback: current locale → en → key).
  Supports `{name}` interpolation.
- Keys: ignaui uses simple reserved words (`close`, `next`, `search`...). App translations can be added in the same dictionaries; use your own prefix for app keys if you want to avoid collisions.

```ts
import { locale, addLang, t } from "ignaui";

addLang({
  en: { hello: "Hello", welcome: "Welcome, {name}" },
  es: { hello: "Hola", welcome: "Bienvenido, {name}" },
});
locale("es");
p({}, t("hello")); // reactive
p({}, t("welcome", { name: "Natxo" }));
```

## Recipes

```ts
// Form
const name = signal("");
Form(
  { title: "Profile", actions: Button({ type: "submit" }, "Save"),
    onsubmit: (e: Event) => e.preventDefault() },
  Field({ label: "Name" },
    Input({ value: name, oninput: (e: Event) =>
      name((e.target as HTMLInputElement).value) })),
);

// Dialog (controlled)
const open = signal(false);
Button({ onclick: () => open(true) }, "Open");
Dialog({
  open, onOpenChange: (v) => open(v),
  title: "Delete project?",
  footer: [
    Button({ variant: "outline", onclick: () => open(false) }, "Cancel"),
    Button({ variant: "error", onclick: () => {
      open(false); toast({ title: "Deleted", variant: "success" });
    } }, "Delete"),
  ],
}, "This cannot be undone.");

// DataTable
DataTable({
  columns: [
    { key: "name", header: "Name", sortable: true, filter: "text" },
    { key: "role", header: "Role", filter: "select",
      filterOptions: [{ value: "admin", label: "Admin" }] },
  ],
  rows,
  height: 360,
  pin: ["name"],          // keep the name column visible on h-scroll
  select: "multiple",     // checkbox column: "single" | "multiple" | false
  groupBy: ["team"],
  onSelectionChange: (s) => console.log(s.rowIndexes, s.cells),
});
```

## Theme

- Tokens live in `:root` and `.dark`; toggle dark mode with
  `document.documentElement.classList.toggle("dark", on)`.
- Override in app CSS: `--background --foreground --card --popover --primary
  --primary-foreground --secondary --muted --accent --info --success --warning
  --error` (each with `-foreground`), `--border --input --ring --radius
  --ig-spacing`.
- Prefer tokens over patching `components.css`; use `class` only for local
  tweaks. `layout.css` provides `flex`, `grid`, `gap-*`, `p-*`, `w-*`, etc.

## Docs gallery (this repo)

A page is a `ComponentPage` in `docs/components/<id>.ts`
(`{id, title, description, demos?, props?, events?}`), registered in
`docs/components/index.ts`. `demos` is a list of `{id, label, code}` examples
rendered in a Playground whose scope exposes ignaJS (`signal`, `computed`,
`effect`, `h`, tags) and all ignaui exports; every `code` snippet must
`return` a node or array. Build/serve with `bun run scripts/serve-docs.ts` →
http://localhost:4173 (rebuilds on save).
