import type { ComponentPage } from "../page.ts";

const dataCode = `const names = [
  "Ada Lovelace", "Alan Turing", "Grace Hopper", "Linus Torvalds",
  "Margaret Hamilton", "Barbara Liskov", "Donald Knuth", "Edsger Dijkstra",
  "Ken Thompson", "Dennis Ritchie",
];

const roles = ["Admin", "Editor", "Viewer", "Manager"];
const teams = ["Platform", "Design", "Data", "Ops"];
const statuses = ["active", "inactive", "pending"];

const rows = Array.from({ length: 120 }, (_, i) => ({
  id: i + 1,
  name: names[i % names.length] + (i >= names.length ? " " + (Math.floor(i / names.length) + 1) : ""),
  email: "user" + (i + 1) + "@example.com",
  role: roles[Math.floor(i / 4) % roles.length],
  team: teams[i % teams.length],
  age: 22 + ((i * 7) % 38),
  salary: 45000 + ((i * 3250) % 90000),
  status: statuses[i % statuses.length],
  joined: "20" + (10 + (i % 15)) + "-" + String((i % 12) + 1).padStart(2, "0") + "-" + String((i % 28) + 1).padStart(2, "0"),
}));`;

const columnsCode = `const columns = [
  { key: "id", header: "ID", width: 64, sortable: true, filter: "number" },
  { key: "name", header: "Name", width: 180, sortable: true, filter: "text" },
  { key: "email", header: "Email", width: 230, sortable: true, filter: "text" },
  { key: "team", header: "Team", width: 110, sortable: true, filter: { type: "select", options: teams.map((t) => ({ value: t, label: t })) } },
  { key: "role", header: "Role", width: 110, sortable: true, filter: { type: "select", options: roles.map((r) => ({ value: r, label: r })) } },
  { key: "age", header: "Age", width: 80, sortable: true, align: "right", filter: "number" },
  { key: "salary", header: "Salary", width: 120, sortable: true, align: "right", filter: "number", cell: (r) => "$" + r.salary.toLocaleString() },
  { key: "status", header: "Status", width: 105, sortable: true, filter: { type: "select", options: statuses.map((s) => ({ value: s, label: s })) }, cell: (r) => Tag({ variant: r.status === "active" ? "default" : r.status === "pending" ? "secondary" : "outline" }, r.status) },
  { key: "joined", header: "Joined", width: 120, sortable: true, filter: "date" },
];`;

export const dataTablePage: ComponentPage = {
  id: "data-table",
  title: "DataTable",
  description:
    "Virtualized data grid (also exported as DataGrid): Excel-like cell selection by default, optional checkbox selection, sorting (Shift for multi-column), filter popovers built with ignaUI controls, server-driven search/filter/pagination mode, configurable pinned columns, autofit, multilevel grouping tree, master-detail expandable rows (nested tables), inline or dialog editing, fixed header, keyboard navigation, semantic per-cell colors (cellStyle) and CSV/XLSX export. Call DataTable() once: do not rebuild it inside a reactive child getter or computed, or viewport updates can loop and freeze the tab; toggle hidden/style or update reactive props instead.",
  demos: [
    {
      id: "sizes",
      label: "Row sizes",
      code: `// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { DataTable, Tag } from "ignaui";

${dataCode}
${columnsCode}

return div({ class: "grid gap-4" },
  ["sm", "default", "lg"].map((size) =>
    div({ class: "grid gap-1" }, [
      p({ class: "demo-desc" }, 'size: "' + size + '"'),
      DataTable({
        columns: columns.slice(0, 5),
        rows: rows.slice(0, 6),
        rowKey: (r) => r.id,
        size,
        mode: "pagination",
        pageSize: 6,
        pin: ["name"],
        autofit: true,
      }),
    ]),
  ),
);`,
    },
    {
      id: "virtual",
      label: "Virtual & grouping",
      code: `// import { signal } from "ignajs";
// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { DataTable, Tag } from "ignaui";

${dataCode}
${columnsCode}

const status = signal("Select rows or cells to see the count.");

return div({ class: "grid gap-3" }, [
  DataTable({
    columns,
    rows,
    rowKey: (r) => r.id,
    mode: "virtual",
    height: 420,
    autofit: false,
    pin: ["name"],
    select: "multiple",
    groupBy: ["team", "role"],
    onSelectionChange: (s) => status(s.count + " selected"),
    onRowAction: (row) => status("Row action: " + row.name),
  }),
  p({ class: "demo-desc" }, () => status()),
]);`,
    },
    {
      id: "styles",
      label: "Cell styles",
      code: `// import { DataTable } from "ignaui";

${dataCode}

const coloredColumns = [
  { key: "name", header: "Name", width: 180, sortable: true },
  {
    key: "role",
    header: "Role",
    width: 110,
    cellStyle: (_r, v) => v === "Admin"
      ? { background: "#ede9fe", color: "#5b21b6", bold: true }
      : undefined,
  },
  {
    key: "age",
    header: "Age",
    width: 80,
    align: "right",
    cellStyle: (r) => r.role === "Admin" && r.age >= 55
      ? { background: "#fee2e2", color: "#991b1b" }
      : undefined,
  },
  {
    key: "salary",
    header: "Salary",
    width: 120,
    align: "right",
    cellStyle: (r) => r.salary > 110000
      ? { background: "#dcfce7", color: "#166534", bold: true }
      : undefined,
  },
  {
    key: "status",
    header: "Status",
    width: 105,
    cell: (r) => r.status,
    cellStyle: (_r, v) => v === "pending"
      ? { background: "#fef9c3", color: "#854d0e" }
      : undefined,
  },
];

return DataTable({
  columns: coloredColumns,
  rows: rows.slice(0, 60),
  rowKey: (r) => r.id,
  mode: "pagination",
  pageSize: 8,
  height: 360,
  autofit: false,
  rowStyle: (r) => r.role === "Manager" ? { background: "#f1f5f9", color: "#475569" } : undefined,
});`,
    },
    {
      id: "pagination",
      label: "Pagination & single selection",
      code: `// import { DataTable, Tag } from "ignaui";

${dataCode}
${columnsCode}

return DataTable({
  columns,
  rows: rows.slice(0, 60),
  rowKey: (r) => r.id,
  mode: "pagination",
  pageSize: 8,
  height: 390,
  select: "single",
  pin: ["name"],
  autofit: false,
});`,
    },
    {
      id: "server",
      label: "Server mode (debounced search + pagination)",
      code: `// import { signal } from "ignajs";
// import { DataTable } from "ignaui";

const all = [
  { id: 1, name: "Ana García", email: "ana@example.com", team: "Platform", role: "Admin", status: "active" },
  { id: 2, name: "Luis Pérez", email: "luis@example.com", team: "Design", role: "Editor", status: "active" },
  { id: 3, name: "Marta Ruiz", email: "marta@example.com", team: "Data", role: "Manager", status: "pending" },
  { id: 4, name: "Tom Vidal", email: "tom@example.com", team: "Ops", role: "Viewer", status: "inactive" },
  { id: 5, name: "Ada Lovelace", email: "ada@example.com", team: "Platform", role: "Admin", status: "active" },
  { id: 6, name: "Alan Turing", email: "alan@example.com", team: "Data", role: "Editor", status: "active" },
  { id: 7, name: "Grace Hopper", email: "grace@example.com", team: "Ops", role: "Manager", status: "active" },
  { id: 8, name: "Linus Torvalds", email: "linus@example.com", team: "Platform", role: "Editor", status: "pending" },
  { id: 9, name: "Margaret Hamilton", email: "margaret@example.com", team: "Design", role: "Viewer", status: "active" },
  { id: 10, name: "Barbara Liskov", email: "barbara@example.com", team: "Data", role: "Admin", status: "inactive" },
  { id: 11, name: "Donald Knuth", email: "donald@example.com", team: "Ops", role: "Editor", status: "active" },
  { id: 12, name: "Dennis Ritchie", email: "dennis@example.com", team: "Platform", role: "Manager", status: "active" },
];

const teams = ["Platform", "Design", "Data", "Ops"];
const roles = ["Admin", "Editor", "Manager", "Viewer"];
const statuses = ["active", "pending", "inactive"];
const pageSize = 5;

// Simulated server state: filtering and paging happen outside the table.
const query = signal("");
const filters = signal({});
const page = signal(1);

const matchingRows = () => {
  const q = query().trim().toLowerCase();
  const active = filters();
  return all.filter((row) => {
    if (q && ![row.name, row.email, row.team, row.role, row.status].join(" ").toLowerCase().includes(q)) {
      return false;
    }
    for (const [key, filter] of Object.entries(active)) {
      if (filter.values?.length && !filter.values.includes(String(row[key]))) return false;
    }
    return true;
  });
};

const rows = () => {
  const list = matchingRows();
  const pages = Math.max(1, Math.ceil(list.length / pageSize));
  const current = Math.min(page(), pages);
  return list.slice((current - 1) * pageSize, current * pageSize);
};

const columns = [
  { key: "name", header: "Name", sortable: false, filter: false },
  { key: "email", header: "Email", filter: false },
  { key: "team", header: "Team", type: "select", options: teams.map((v) => ({ value: v, label: v })) },
  { key: "role", header: "Role", type: "select", options: roles.map((v) => ({ value: v, label: v })) },
  { key: "status", header: "Status", type: "select", options: statuses.map((v) => ({ value: v, label: v })) },
];

return div({ class: "grid gap-2" }, [
  DataTable({
    columns,
    rows,
    rowKey: (row) => row.id,
    mode: "pagination",
    pageSize,
    height: 340,
    server: true,
    filterDebounceMs: 250,
    filterPlaceholder: "Search name, email, team…",
    page,
    pageCount: () => Math.max(1, Math.ceil(matchingRows().length / pageSize)),
    onPageChange: (next) => page(next),
    onFilterChange: (state) => {
      query(state.global);
      filters(state.columns);
      page(1);
    },
  }),
  p({ class: "demo-desc" }, () => matchingRows().length + " matching rows in the simulated server result; the table shows only the current page."),
]);`,
    },
    {
      id: "master-detail",
      label: "Master-detail & editing (policies → receipts)",
      code: `// import { signal } from "ignajs";
// import { DataTable } from "ignaui";

const policies = signal([
  { id: "P-1001", holder: "Ana García", product: "Auto", premium: 640, status: "active", start: "2024-01-15" },
  { id: "P-1002", holder: "Luis Pérez", product: "Home", premium: 410, status: "active", start: "2024-03-02" },
  { id: "P-1003", holder: "Marta Ruiz", product: "Life", premium: 890, status: "pending", start: "2024-06-20" },
  { id: "P-1004", holder: "Tom Vidal", product: "Auto", premium: 560, status: "cancelled", start: "2023-11-08" },
]);

const receipts = signal([
  { id: "R-1", policyId: "P-1001", number: 1, due: "2024-02-01", amount: 53.33, paid: true },
  { id: "R-2", policyId: "P-1001", number: 2, due: "2024-03-01", amount: 53.33, paid: true },
  { id: "R-3", policyId: "P-1001", number: 3, due: "2024-04-01", amount: 53.34, paid: false },
  { id: "R-4", policyId: "P-1002", number: 1, due: "2024-04-01", amount: 34.17, paid: true },
  { id: "R-5", policyId: "P-1002", number: 2, due: "2024-05-01", amount: 34.17, paid: false },
  { id: "R-6", policyId: "P-1003", number: 1, due: "2024-07-20", amount: 74.17, paid: false },
]);

const statuses = [
  { value: "active", label: "Active" },
  { value: "pending", label: "Pending" },
  { value: "cancelled", label: "Cancelled" },
];

return DataTable({
  title: "Policies",
  columns: [
    { key: "id", header: "Policy", width: 110, editable: false },
    { key: "holder", header: "Holder", width: 170, sortable: true, type: "text" },
    { key: "product", header: "Product", width: 110, type: "select", options: [
      { value: "Auto", label: "Auto" }, { value: "Home", label: "Home" }, { value: "Life", label: "Life" },
    ] },
    { key: "premium", header: "Premium", width: 120, align: "right", type: "money", currency: "EUR" },
    { key: "start", header: "Start", width: 130, type: "date" },
    { key: "status", header: "Status", width: 110, type: "select", options: statuses },
  ],
  rows: policies,
  rowKey: (policy) => policy.id,
  editable: true,
  select: "multiple",
  expandable: true,
  canExpand: (policy) => receipts().some((r) => r.policyId === policy.id),
  expandMultiple: true,
  // Saving a policy updates its row; + creates a new one. The expanded receipts table stays mounted.
  onSave: (row, original) => {
    if (original) policies(policies().map((p) => (p.id === original.id ? row : p)));
    else {
      const max = policies().reduce((n, p) => {
        const m = /(\d+)/.exec(String(p.id));
        return Math.max(n, m ? Number(m[1]) : 0);
      }, 0);
      const id = "P-" + String(max + 1).padStart(4, "0");
      policies([{ ...row, id }, ...policies()]);
    }
  },
  onBatchEdit: ({ colKey, rows: changes }) => {
    const next = new Map(changes.map((c) => [c.rowId, c.newValue]));
    policies(policies().map((p) => (next.has(p.id) ? { ...p, [colKey]: next.get(p.id) } : p)));
  },
  onDelete: (rows) => {
    const ids = new Set(rows.map((r) => r.id));
    policies(policies().filter((p) => !ids.has(p.id)));
    receipts(receipts().filter((r) => !ids.has(r.policyId)));
  },
  expandedContent: (policy) => DataTable({
    title: () => "Receipts — " + policy.id + " · " + policy.holder,
    columns: [
      { key: "number", header: "#", width: 56, editable: false },
      { key: "due", header: "Due date", width: 130, type: "date" },
      { key: "amount", header: "Amount", width: 120, type: "money", currency: "EUR", align: "right" },
      { key: "paid", header: "Paid", width: 90, type: "boolean" },
    ],
    rows: () => receipts().filter((r) => r.policyId === policy.id),
    rowKey: (receipt) => receipt.id,
    size: "sm",
    editable: true,
    select: "multiple",
    height: 190,
    // Saving a receipt updates only this policy's data; + adds a new receipt.
    onSave: (row, original) => {
      if (original) receipts(receipts().map((r) => (r.id === original.id ? row : r)));
      else {
        const mine = receipts().filter((r) => r.policyId === policy.id);
        const maxId = receipts().reduce((n, r) => {
          const m = /(\d+)/.exec(String(r.id));
          return Math.max(n, m ? Number(m[1]) : 0);
        }, 0);
        const number = mine.reduce((n, r) => Math.max(n, Number(r.number) || 0), 0) + 1;
        receipts([{ ...row, id: "R-" + (maxId + 1), policyId: policy.id, number }, ...receipts()]);
      }
    },
    onBatchEdit: ({ colKey, rows: changes }) => {
      const next = new Map(changes.map((c) => [c.rowId, c.newValue]));
      receipts(receipts().map((r) => (next.has(r.id) ? { ...r, [colKey]: next.get(r.id) } : r)));
    },
    onDelete: (rows) => {
      const ids = new Set(rows.map((r) => r.id));
      receipts(receipts().filter((r) => !ids.has(r.id)));
    },
  }),
});`,
    },
    {
      id: "chart",
      label: "Table + Chart",
      code: `// import { signal } from "ignajs";
// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { Chart, DataTable } from "ignaui";

${dataCode}

const viewRows = signal(rows.slice(0, 30));

const tableColumns = [
  { key: "name", header: "Name", sortable: true, filter: "text" },
  { key: "salary", header: "Salary", align: "right", sortable: true, filter: "number", cell: (r) => "$" + r.salary.toLocaleString() },
  { key: "age", header: "Age", align: "right", sortable: true, filter: "number" },
];

return div({ class: "grid gap-3" }, [
  DataTable({
    columns: tableColumns,
    rows: rows.slice(0, 30),
    rowKey: (r) => r.id,
    mode: "pagination",
    pageSize: 10,
    height: 320,
    autofit: false,
    onFilterChange: (s) => viewRows(s.rows),
    onSortChange: (s) => viewRows(s.rows),
  }),
  Chart({
    type: "bar",
    data: () => viewRows(),
    x: "name",
    y: [{ key: "salary", label: "Salary", color: "#3b82f6" }],
    height: 280,
    tooltip: true,
    legend: false,
  }),
]);`,
    },
    {
      id: "actions",
      label: "Row actions",
      code: `// import { signal } from "ignajs";
// import { DataTable } from "ignaui";

const rows = signal([
  { id: 1, name: "Ana", role: "Admin", team: "Platform" },
  { id: 2, name: "Luis", role: "Editor", team: "Design" },
  { id: 3, name: "Marta", role: "Viewer", team: "Ops" },
  { id: 4, name: "Tom", role: "Editor", team: "Platform" },
]);

const columns = [
  { key: "name", header: "Name", sortable: true, filter: "text" },
  { key: "role", header: "Role", sortable: true, filter: "text" },
  { key: "team", header: "Team", sortable: true, filter: "text" },
];

return DataTable({
  columns,
  rows,
  rowKey: (row) => row.id,
  select: "multiple",
  onAdd: () => console.log("add"),
  onEdit: (row) => console.log("edit", row),
  onDuplicate: (value, row, colKey) => console.log("copy", colKey, value, row),
  onDelete: (rows) => console.log("delete", rows),
});`,
    },
    {
      id: "custom-actions",
      label: "Custom actions",
      code: `// import { signal } from "ignajs";
// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { DataTable } from "ignaui";

const rows = signal([
  { id: 1, name: "Ana", role: "Admin", team: "Platform" },
  { id: 2, name: "Luis", role: "Editor", team: "Design" },
  { id: 3, name: "Marta", role: "Viewer", team: "Ops" },
  { id: 4, name: "Tom", role: "Editor", team: "Platform" },
]);

const columns = [
  { key: "name", header: "Name", sortable: true, filter: "text" },
  { key: "role", header: "Role", sortable: true, filter: "text" },
  { key: "team", header: "Team", sortable: true, filter: "text" },
];

const status = signal("Select one or more rows.");

return div({ class: "grid gap-2" }, [
  DataTable({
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
          status("Archived " + ctx.rows.length + " row(s): " + ctx.rows.map((r) => r.name).join(", "));
          ctx.clearSelection();
        },
      },
      {
        label: "Summary",
        text: "Summary",
        variant: "outline",
        onClick: (ctx) => status("Filtered: " + ctx.filteredRows.length + " · Total: " + ctx.allRows.length),
      },
    ],
  }),
  p({ class: "demo-desc" }, () => status()),
]);`,
    },
    {
      id: "row-drag",
      label: "Drag rows",
      code: `// import { signal } from "ignajs";
// import { DataTable } from "ignaui";

const rows = signal([
  { id: 1, name: "Ana", role: "Admin", team: "Platform" },
  { id: 2, name: "Luis", role: "Editor", team: "Design" },
  { id: 3, name: "Marta", role: "Viewer", team: "Ops" },
  { id: 4, name: "Tom", role: "Editor", team: "Platform" },
]);

const columns = [
  { key: "name", header: "Name" },
  { key: "role", header: "Role" },
  { key: "team", header: "Team" },
];

return DataTable({
  columns,
  rows,
  rowKey: (row) => row.id,
  rowDraggable: true,
  pagination: false,
  onRowReorder: (from, to) => {
    const next = rows().slice();
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    rows(next);
  },
});`,
    },
    {
      id: "editable",
      label: "Editable & typed columns",
      code: `// import { signal } from "ignajs";
// import { DataTable } from "ignaui";

const rows = signal([
  { id: 1, name: "Ana", role: "Admin", salary: 52000, joined: "2021-03-15", active: true },
  { id: 2, name: "Luis", role: "Editor", salary: 47500.5, joined: "2022-07-01", active: false },
  { id: 3, name: "Marta", role: "Viewer", salary: 39800, joined: "2023-11-20", active: true },
]);

const roles = ["Admin", "Editor", "Viewer"].map((v) => ({ value: v, label: v }));

const columns = [
  { key: "id", header: "ID", width: 64, editable: false },
  { key: "name", header: "Name", type: "text", sortable: true },
  { key: "role", header: "Role", type: "select", options: roles, sortable: true },
  { key: "salary", header: "Salary", type: "money", currency: "EUR", sortable: true, align: "right" },
  { key: "joined", header: "Joined", type: "date", format: "medium", sortable: true },
  { key: "active", header: "Active", type: "boolean", sortable: true },
];

return DataTable({
  columns,
  rows,
  rowKey: (row) => row.id,
  editable: true,
  rowEditable: (row) => row.id !== 3,
  filters: true,
  select: "multiple",
  pageSize: 8,
  onSave: (row, original) => {
    if (original) rows(rows().map((r) => (r.id === original.id ? row : r)));
    else {
      const id = Math.max(0, ...rows().map((r) => r.id)) + 1;
      rows([{ ...row, id }, ...rows()]);
    }
  },
  onBatchEdit: ({ colKey, rows: changes }) => {
    const next = new Map(changes.map((c) => [c.rowId, c.newValue]));
    rows(rows().map((r) => (next.has(r.id) ? { ...r, [colKey]: next.get(r.id) } : r)));
  },
});`,
    },
    {
      id: "editable-defaults",
      label: "Draft defaults & creatable combobox",
      code: `// import { signal } from "ignajs";
// import { DataTable } from "ignaui";

const rows = signal([
  { id: 1, name: "Ana", status: "active" },
]);

const statuses = [
  { value: "active", label: "Active" },
  { value: "pending", label: "Pending" },
];

return DataTable({
  columns: [
    { key: "id", header: "ID", width: 64, editable: false },
    { key: "name", header: "Name", type: "text", defaultValue: "New" },
    {
      key: "status",
      header: "Status",
      type: "combobox",
      options: statuses,
      defaultValue: () => "active",
      creatable: true,
      createLabel: (v) => "Add status «" + v + "»",
    },
  ],
  rows,
  rowKey: (row) => row.id,
  editable: true,
  onSave: (row, original) => {
    if (original) rows(rows().map((r) => (r.id === original.id ? row : r)));
    else {
      const id = Math.max(0, ...rows().map((r) => r.id)) + 1;
      rows([{ ...row, id }, ...rows()]);
    }
  },
});`,
    },
    {
      id: "dialog-edit",
      label: "Edit dialog (full-width Fields + hidden columns)",
      code: `// import { signal } from "ignajs";
// import { DataTable } from "ignaui";

const rows = signal([
  { id: 1, name: "Ana", status: "active", notes: "VIP customer" },
  { id: 2, name: "Luis", status: "pending", notes: "" },
]);

const statuses = [
  { value: "active", label: "Active" },
  { value: "pending", label: "Pending" },
];

return DataTable({
  columns: [
    { key: "id", header: "ID", width: 64, editable: false },
    { key: "name", header: "Name", type: "text", dialogOrder: 1 },
    {
      key: "status",
      header: "Status",
      type: "select",
      options: statuses,
      dialogOrder: 2,
    },
    {
      key: "notes",
      header: "Notes",
      type: "text",
      hide: true,
      dialogOrder: 3,
    },
  ],
  rows,
  rowKey: (row) => row.id,
  editable: true,
  editMode: "dialog",
  editDialog: {
    title: (row) => (row ? "Edit " + row.name : "New record"),
    width: 480,
  },
  onSave: (row, original) => {
    if (original) rows(rows().map((r) => (r.id === original.id ? row : r)));
    else {
      const id = Math.max(0, ...rows().map((r) => r.id)) + 1;
      rows([{ ...row, id }, ...rows()]);
    }
  },
});`,
    },
    {
      id: "view",
      label: "View row (Winbox + hidden columns)",
      code: `// import { DataTable } from "ignaui";

const rows = [
  {
    id: 1,
    name: "Ana",
    status: "active",
    notes: "A very long note that is truncated in the table cell but shown in full inside the Winbox, including hidden columns.",
  },
  {
    id: 2,
    name: "Luis",
    status: "pending",
    notes: "Short note.",
  },
];

return DataTable({
  columns: [
    { key: "id", header: "ID", width: 64 },
    { key: "name", header: "Name", type: "text" },
    { key: "status", header: "Status", type: "text" },
    {
      key: "notes",
      header: "Notes",
      type: "text",
      hide: true,
    },
  ],
  rows,
  rowKey: (row) => row.id,
  select: "multiple",
  viewable: true,
  viewDialog: {
    title: (row) => "Record #" + row.id,
    width: 520,
    height: 420,
  },
});`,
    },
  ],
  usage: "DataTable({ PROPS, EVENTS }) · DataGrid({ PROPS, EVENTS })",
  props: [
    { name: "rows", type: "Row[] | (() => Row[])", description: "Data rows. Pass an array or a getter/signal for reactive updates. Row shape is defined by your columns (key) and rowKey. Keep the DataTable instance stable: build it once and update this getter instead of re-calling DataTable() from a reactive child getter." },
    { name: "columns", type: "DataTableColumn<Row>[]", description: "Column definitions.", of: [
      { name: "key", type: "string", description: "Field key in the row object." },
      { name: "header", type: "Child", description: "Header content." },
      { name: "cell", type: "(row) => Child", description: "Custom cell renderer; receives the row." },
      { name: "cellStyle", type: "(row, value) => { background?, color?, bold?, italic? } | undefined", description: "Semantic per-cell style. Applied to the <td> and forwarded to XLSX export. Use value for single-cell rules, row for cross-column rules." },
      { name: "cellClass", type: "(row, value) => string | undefined", description: "Extra CSS class for the <td> (UI only, not exported)." },
      { name: "align", type: '"left" | "center" | "right"', description: "Cell/text alignment." },
      { name: "width", type: "number", description: "Column width in px." },
      { name: "minWidth", type: "number", description: "Minimum width in px." },
      { name: "sortable", type: "boolean", description: "Enables sorting for this column." },
      { name: "sortValue", type: "(row) => unknown", description: "Custom value used for sorting." },
      { name: "type", type: '"text" | "number" | "decimal" | "money" | "date" | "datetime" | "select" | "combobox" | "boolean"', description: "Semantic type: drives the inline editor, the derived superfilter, value normalization on save and read-mode display. Omit for legacy columns." },
      { name: "editable", type: "boolean", default: "true", description: "Opt out of inline editing with false; only applies when the table sets editable." },
      { name: "options", type: "Array<{ value, label }> | (() => Array<{ value, label }>)", description: "Select/combobox options, shared by editor, filter and display. A getter keeps options reactive (e.g. server facets). Omit on select/combobox to derive unique values from rows." },
      { name: "defaultValue", type: "unknown | (() => unknown)", description: "Initial value for the draft row opened by the + action. A getter is evaluated once at that moment, then normalized by column type (boolean, date, number, option value or string). Ignored when editing existing rows." },
      { name: "creatable", type: "boolean", description: "Combobox columns only: lets the user type a value that is not in options. onSave receives that raw string." },
      { name: "createLabel", type: "(value: string) => string", description: "Combobox create-row label when creatable is enabled (defaults to the ignaUI create text)." },
      { name: "currency", type: "string", description: "ISO currency code for money columns (defaults to USD for en, EUR otherwise)." },
      { name: "precision", type: "number", description: "Maximum fraction digits for number/decimal/money display." },
      { name: "format", type: '"short" | "medium" | "long" | "full"', description: "Date/datetime display preset. Omitted shows the raw stored value." },
      { name: "filter", type: '"text" | "number" | "date" | "select" | { type, options? } | false', description: "Legacy explicit filter, or false to opt out of a type-derived filter. Typed columns filter from type automatically." },
      { name: "filterOptions", type: "Array<{ value, label }>", description: "Select filter options (legacy alternative to filter.options)." },
      { name: "dialogOrder", type: "number", description: "Order of this field in the edit dialog. Omitted: keeps its position in the columns array. Only used when editMode is \"dialog\"." },
      { name: "hide", type: "boolean", default: "false", description: "Hide the column from the table. It still participates in the edit draft and in the edit dialog." },
      { name: "pinned", type: '"left" | "right" | false', description: "Pin the column to a side." },
      { name: "class", type: "string", description: "Extra CSS class for the column cells." },
    ] },
    { name: "rowKey", type: "(row, index) => string | number", description: "Stable key used by selection and row drag." },
    { name: "rowStyle", type: "(row) => { background?, color?, bold?, italic? } | undefined", description: "Semantic style applied to every cell of a row (UI only). cellStyle wins on conflicts." },
    { name: "rowClass", type: "(row) => string | undefined", description: "CSS class added to the <tr> (UI only)." },
    { name: "rowDraggable", type: "boolean", default: "false", description: "Enables native drag-and-drop row reordering on flat rows (disabled when grouped)." },
    { name: "mode", type: '"virtual" | "pagination"', default: '"virtual"', description: "Virtual scroll or paginated leaf rows." },
    { name: "size", type: '"sm" | "default" | "lg"', default: '"default"', description: "Fixed row height (32 / 40 / 48px)." },
    { name: "height", type: "number | string", default: "420 (virtual)", description: "Viewport height. Applies to virtual mode by default; set it in pagination mode to keep a stable height." },
    { name: "pageSize", type: "number", default: "20", description: "Leaf rows per page (pagination mode)." },
    { name: "server", type: "boolean", default: "false", description: "Server-driven mode: rows arrive already filtered, sorted and paged. Search and column filters only emit onFilterChange and are not applied locally; sorting only emits onSortChange." },
    { name: "filterDebounceMs", type: "number", default: "250", description: "Debounce in ms for global search and column filter changes when server is true." },
    { name: "page", type: "number | (() => number)", description: "Controlled current page (server mode). Use with pageCount, onPageChange and a reactive rows source." },
    { name: "pageCount", type: "number | (() => number)", description: "Controlled total page count (server mode)." },
    { name: "pin", type: "string[]", description: 'Column keys pinned to the left, e.g. pin: ["name"]. Pinned headers stay visible while scrolling in both directions.' },
    { name: "autofit", type: "boolean", default: "true", description: "Scale columns to fill the available width." },
    { name: "select", type: '"single" | "multiple" | false', default: "false", description: "Checkbox column at the start of the grid." },
    { name: "editable", type: "boolean", default: "false", description: "Master switch for editing. The + action opens a draft row at the top (inline) or the edit dialog; selecting one row shows the edit action; selecting a range in one column (2+ rows) shows the range edit action in inline mode. Save emits onSave/onBatchEdit and Cancel/Escape discards." },
    { name: "editMode", type: '"inline" | "dialog"', default: '"inline"', description: "How the +/pencil actions edit rows. inline opens the draft row; dialog opens a form dialog with one full-width floating-label Field per column (including columns with hide: true) and a fixed footer with Cancel/Save." },
    { name: "editDialog", type: "DataTableDialogConfig<Row>", description: "Optional dialog configuration for editMode \"dialog\".", of: [
      { name: "title", type: "Child | ((row) => Child)", description: "Dialog title; a function receives the row being edited (null for new). Defaults to Edit / New." },
      { name: "description", type: "Child | ((row) => Child)", description: "Description shown under the title." },
      { name: "width", type: "number | string", description: "Dialog panel width (number in px or CSS width)." },
      { name: "field", type: "(col, value, write) => Child | false", description: "Custom control for a column; return false to fall back to the type-derived editor." },
      { name: "onCancel", type: "() => void", description: "Called when the user cancels or closes the dialog." },
    ] },
    { name: "rowEditable", type: "(row) => boolean", description: "Per-row predicate deciding which rows can be edited. Omitted: every row can be edited. UI-only gate: enforce the same rule on the server before persisting changes." },
    { name: "viewable", type: "boolean", default: "false", description: "Master switch for the read-only view action: selecting exactly one row (checkbox or single cell) shows a magnifier button that opens a resizable Winbox with every column, including columns with hide: true, wrapping long values in full instead of truncating them." },
    { name: "viewDialog", type: "DataTableViewConfig<Row>", description: "Optional Winbox configuration for the view action.", of: [
      { name: "title", type: "Child | ((row) => Child)", description: "Window title; a function receives the row being viewed. Defaults to View." },
      { name: "width", type: "number", description: "Initial window width in px (default 560)." },
      { name: "height", type: "number", description: "Initial window height in px (default 420)." },
    ] },
    { name: "filters", type: "boolean", default: "true", description: "Master switch for type-derived superfilters (text/select/combobox: multi-combobox narrowing; number/decimal/money: min/max; date/datetime: range picker)." },
    { name: "expandable", type: "boolean", default: "false", description: "Master-detail rows: adds a leading chevron column and renders expandedContent(row) inline below expanded rows. Each level is an independent DataTable (own columns, selection, editing, footer), so arbitrary nesting depth and lazy loading come for free — expandedContent only runs when the row is expanded and stays mounted while the parent re-renders." },
    { name: "canExpand", type: "(row) => boolean", description: "Per-row predicate deciding which rows show the expand chevron. Omitted: every row can expand." },
    { name: "expandedContent", type: "(row) => Child", description: "Content rendered in the expansion row below an expanded row, typically a nested DataTable. Required for expandable." },
    { name: "expandMultiple", type: "boolean", default: "false", description: "Allow several rows expanded at once. false behaves as an accordion (one expanded row at a time)." },
    { name: "cellSelection", type: "boolean", default: "true", description: "Excel-like cell range selection with drag and keyboard." },
    { name: "groupBy", type: "string[]", description: "Multilevel grouping rendered as an expandable tree." },
    { name: "filterKey / filterPlaceholder", type: "string", description: "Restrict the global filter to one key; placeholder text." },
    { name: "title", type: "Child", description: "Title shown centered in the actions bar. Handy for master-detail to label each nested table (e.g. title: () => \"Receipts — \" + policy.id)." },
    { name: "actions", type: "DataTableAction<Row>[] | Child | Child[]", description: "Custom buttons appended to the actions bar. Descriptor actions receive a context with selected rows and table data; raw Child elements are rendered as-is.", of: [
      { name: "label", type: "string | (() => string)", description: "Accessible name and tooltip; also visible text when no icon/text is set." },
      { name: "icon", type: "IconName | Child", description: "Built-in icon name or custom icon node. Without text, renders an icon-only button with tooltip." },
      { name: "text", type: "Child", description: "Visible button text (defaults to label for text buttons)." },
      { name: "onClick", type: "(context) => void", description: "Click handler. context = { rows, rowIndexes, selection, filteredRows, allRows, clearSelection }." },
      { name: "variant", type: "ButtonVariant", description: "Button variant (default: ghost for icon-only, default for text)." },
      { name: "size", type: "ButtonSize", description: "Button size (icon-only defaults to icon)." },
      { name: "danger", type: "boolean", description: "Red danger styling." },
      { name: "disabled", type: "boolean | (context) => boolean", description: "Disable statically or from the current context." },
      { name: "visible", type: "boolean | (context) => boolean", description: "Hide statically or from the current context." },
      { name: "class", type: "string", description: "Extra CSS class for the button." },
    ] },
    { name: "stickyHeader", type: "boolean", default: "true", description: "Keep the header visible while scrolling vertically." },
    { name: "empty", type: "Child", description: "Content shown when there are no rows." },
    { name: "loading", type: "boolean | (() => boolean)", description: "Shows the loading state." },
  ],
  events: [
    { name: "onSelectionChange", type: "(selection) => void", description: "Receives selected rows and indexes, cell refs, columns, range and count (filtered, sorted and grouped leaves)." },
    { name: "onRowAction", type: "(row) => void", description: "Row action (open a Dialog or Winbox to edit)." },
    { name: "onRowReorder", type: "(fromIndex, toIndex) => void", description: "Called when a row is dropped at a new position (source row indexes)." },
    { name: "onAdd", type: "() => void", description: "Shows the add (+) action in the top bar (legacy mode when editable is off)." },
    { name: "onEdit", type: "(row, rowIndex) => void", description: "Shows the edit action when exactly one row is selected (legacy mode when editable is off)." },
    { name: "onSave", type: "(row, original | null) => void", description: "Inline edit commit. original is null for a new row from +; values are normalized by column type (text string, number int, decimal/money number, date/datetime ISO string, select/combobox option value, boolean bool)." },
    { name: "onBatchEdit", type: "({ colKey, rows }) => void", description: "Single-column range edit commit: one normalized value applied to every selected row in that column. rows contains one { rowId, rowIndex, oldValue, newValue } per row (rowId comes from rowKey, or the row index when rowKey is not set)." },
    { name: "onDuplicate", type: "(value, row, colKey) => void", description: "Shows the copy action when exactly one cell is selected; copies the cell value to clipboard." },
    { name: "onDelete", type: "(rows, rowIndexes) => void", description: "Shows the delete action when one or more rows are selected." },
    { name: "onFilterChange", type: "(state) => void", description: "Fires when the global or a column filter changes. Receives `{ global, columns, rows, rowIndexes }`. In local mode `rows` are the filtered rows in the current sort order (ready to feed e.g. Chart); in server mode use `global` and `columns` to query your backend and update `rows`." },
    { name: "onPageChange", type: "(page: number) => void", description: "Fires when the user navigates to another page; use with page/pageCount in server mode to load that page from the backend." },
    { name: "onSortChange", type: "(state) => void", description: "Fires when sorting changes (header click, context menu, reset). Receives `{ sorts, rows, rowIndexes }` — `rows` are the filtered rows in the current sort order." },
  ],
};
