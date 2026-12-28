import type { ComponentPage } from "../page.ts";

export const codePage: ComponentPage = {
  id: "code",
  title: "Code",
  description:
    "Displays code with optional syntax highlighting, line numbers, copy button and title. Supports JavaScript, TypeScript, JSON, CSS and HTML with basic regex-based highlighting. Zero dependencies, lightweight alternative to full syntax highlighters.",
  demos: [
    {
      id: "basic",
      label: "Basic TypeScript",
      code: `// import { Code } from "ignaui";

return Code({ language: "ts" }, "import { signal } from 'ignajs';\\n\\nconst count = signal(0);\\nconst doubled = () => count() * 2;\\n\\nconsole.log(doubled()); // 0");`,
    },
    {
      id: "line-numbers",
      label: "With line numbers",
      code: `// import { Code } from "ignaui";

return Code({ language: "ts", lineNumbers: true }, "function fibonacci(n: number): number {\\n  if (n <= 1) return n;\\n  return fibonacci(n - 1) + fibonacci(n - 2);\\n}\\n\\nconsole.log(fibonacci(10)); // 55");`,
    },
    {
      id: "copyable",
      label: "With copy button",
      code: `// import { Code } from "ignaui";

return Code({ language: "json", copyable: true, title: "package.json" }, '{\\n  "name": "ignaui",\\n  "version": "1.0.0",\\n  "type": "module"\\n}');`,
    },
    {
      id: "full-featured",
      label: "All features",
      code: `// import { Code } from "ignaui";

return Code({ language: "ts", lineNumbers: true, copyable: true, title: "example.ts" }, "import { signal, mount } from 'ignajs';\\nimport { Button } from 'ignaui';\\n\\nconst state = signal('Hello');\\n\\nmount(document.body, () => \\n  Button({ onclick: () => state('World') }, state)\\n);");`,
    },
    {
      id: "css-example",
      label: "CSS highlighting",
      code: `// import { Code } from "ignaui";

return Code({ language: "css", lineNumbers: true }, ".button {\\n  padding: 0.5rem 1rem;\\n  background: #007bff;\\n  color: white;\\n  border-radius: 4px;\\n}\\n\\n.button:hover {\\n  background: #0056b3;\\n}");`,
    },
    {
      id: "reactive",
      label: "Reactive language",
      code: `// import { signal } from "ignajs";
// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { Button, Code } from "ignaui";

const lang = signal("ts");
const codeText = signal("const x = 42;");

return div({ class: "flex flex-col gap-3" }, [
  Code({ language: lang, lineNumbers: true, title: "code.ts" }, codeText),
  Button({ size: "sm", onclick: () => {
    lang(lang() === "ts" ? "js" : "ts");
    codeText("function hello() {\\n  console.log('Hello from ' + lang() + '!');\\n}");
  } }, "Toggle language"),
]);`,
    },
  ],
  props: [
    { 
      name: "language", 
      type: "string | (() => string)", 
      default: '""',
      description: "Programming language for syntax highlighting. Supports: ts, js, javascript, typescript, json, css, html, xml. Unknown languages render without highlighting." 
    },
    { 
      name: "lineNumbers", 
      type: "boolean | (() => boolean)", 
      default: "false",
      description: "Show line numbers in the gutter." 
    },
    { 
      name: "copyable", 
      type: "boolean | (() => boolean)", 
      default: "false",
      description: "Show a copy-to-clipboard button in the header." 
    },
    { 
      name: "title", 
      type: "string | (() => string)", 
      default: '""',
      description: "Optional title or filename to display in the header bar." 
    },
  ],
  content: {
    type: "string",
    description: "The code to display. Can be a plain string. Passed as a child after the props object.",
  },
  usage: 'Code({ language: "ts", lineNumbers: true }, "const x = 42;")',
};