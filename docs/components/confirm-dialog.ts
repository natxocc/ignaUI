import type { ComponentPage } from "../page.ts";

export const confirmDialogPage: ComponentPage = {
  id: "confirm-dialog",
  title: "ConfirmDialog",
  description:
    "Modal confirmation for destructive or irreversible actions. Use it instead of browser confirm() or double-click buttons.",
  demos: [
    {
      id: "basic",
      label: "Basic",
      code: `// import { signal } from "ignajs";
// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { Button, ConfirmDialog } from "ignaui";

const open = signal(false);

return div([
  Button({ variant: "error", onclick: () => open(true) }, "Delete project"),
  ConfirmDialog({
    open,
    onOpenChange: (v) => open(v),
    title: "Delete project?",
    description: "This action cannot be undone.",
    confirmLabel: "Delete",
    onConfirm: () => console.log("deleted"),
  }),
]);`,
    },
    {
      id: "default-variant",
      label: "Default variant",
      code: `// import { signal } from "ignajs";
// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { Button, ConfirmDialog } from "ignaui";

const open = signal(false);

return div([
  Button({ onclick: () => open(true) }, "Publish"),
  ConfirmDialog({
    open,
    onOpenChange: (v) => open(v),
    title: "Publish changes?",
    description: "Your edits will be visible to everyone.",
    confirmLabel: "Publish",
    cancelLabel: "Not yet",
    variant: "default",
    onConfirm: () => console.log("published"),
  }),
]);`,
    },
    {
      id: "blocking",
      label: "Non-dismissible",
      code: `// import { signal } from "ignajs";
// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { Button, ConfirmDialog } from "ignaui";

const open = signal(false);

return div([
  Button({ variant: "error", onclick: () => open(true) }, "Transfer ownership"),
  ConfirmDialog({
    open,
    onOpenChange: (v) => open(v),
    dismissible: false,
    title: "Transfer ownership?",
    description: "Choose Cancel or Transfer to continue.",
    confirmLabel: "Transfer",
    onConfirm: () => console.log("transferred"),
  }),
]);`,
    },
  ],
  usage: "ConfirmDialog({ PROPS, EVENTS })",
  props: [
    { name: "open", type: "boolean | (() => boolean)", description: "Open state, usually a signal." },
    { name: "title", type: "Child", description: "Dialog heading." },
    { name: "description", type: "Child", description: "Supporting text explaining the consequence." },
    { name: "confirmLabel", type: "Child", default: "translated Confirm", description: "Confirm button label." },
    { name: "cancelLabel", type: "Child", default: "translated Cancel", description: "Cancel button label." },
    { name: "variant", type: '"default" | "error"', default: '"error"', description: "Style of the confirm button." },
    { name: "dismissible", type: "boolean", default: "true", description: "Close with Escape or clicking the backdrop." },
    { name: "onConfirm", type: "() => void", description: "Called when the confirm button is clicked; the dialog then closes." },
  ],
  events: [
    { name: "onOpenChange", type: "(open: boolean) => void", description: "Called when the dialog opens or closes, including cancel and confirm." },
  ],
};
