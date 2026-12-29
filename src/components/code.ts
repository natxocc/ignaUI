import { h } from "ignajs";
import type { Child, PropValue } from "ignajs";
import { mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";

export interface CodeProps {
  /** Programming language for syntax highlighting (ts, js, json, html, css, etc.) */
  language?: PropValue<string>;
  /** Show line numbers */
  lineNumbers?: PropValue<boolean>;
  /** Show copy button */
  copyable?: PropValue<boolean>;
  /** Optional title/filename to display in header */
  title?: PropValue<string>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Simple syntax highlighter using regex patterns */
const highlightCode = (code: string, language: string): Child[] => {
  if (!language || !code) return [code];

  const lang = language.toLowerCase();
  
  // JavaScript/TypeScript
  if (lang === "js" || lang === "javascript" || lang === "ts" || lang === "typescript") {
    const tokens: Child[] = [];
    const lines = code.split("\n");
    
    lines.forEach((line, i) => {
      if (i > 0) tokens.push("\n");
      
      // Simple regex-based highlighting
      const parts = line.split(/(`[^`]*`|"[^"]*"|'[^']*'|\b(?:const|let|var|function|class|if|else|for|while|return|import|export|from|async|await|new|this|null|undefined|true|false)\b|\/\/.*$|\b\d+(?:\.\d+)?\b)/g);
      
      parts.forEach(part => {
        if (!part) return;
        
        if (part.startsWith("//")) {
          tokens.push(h("span", { class: "ig-code-comment" }, part));
        } else if (part.startsWith("`") || part.startsWith('"') || part.startsWith("'")) {
          tokens.push(h("span", { class: "ig-code-string" }, part));
        } else if (/^\d/.test(part)) {
          tokens.push(h("span", { class: "ig-code-number" }, part));
        } else if (/^(const|let|var|function|class|if|else|for|while|return|import|export|from|async|await|new|this|null|undefined|true|false)$/.test(part)) {
          tokens.push(h("span", { class: "ig-code-keyword" }, part));
        } else {
          tokens.push(part);
        }
      });
    });
    
    return tokens;
  }
  
  // JSON
  if (lang === "json") {
    const tokens: Child[] = [];
    const parts = code.split(/("(?:[^"\\]|\\.)*"|\b(?:true|false|null)\b|\b\d+(?:\.\d+)?\b)/g);
    
    parts.forEach(part => {
      if (!part) return;
      
      if (part.startsWith('"')) {
        // Check if it's a key (followed by colon) or value
        tokens.push(h("span", { class: "ig-code-string" }, part));
      } else if (/^(true|false|null)$/.test(part)) {
        tokens.push(h("span", { class: "ig-code-keyword" }, part));
      } else if (/^\d/.test(part)) {
        tokens.push(h("span", { class: "ig-code-number" }, part));
      } else {
        tokens.push(part);
      }
    });
    
    return tokens;
  }
  
  // CSS
  if (lang === "css") {
    const tokens: Child[] = [];
    const parts = code.split(/([.#]?[\w-]+(?:\([^)]*\))?\s*:|\/\*[\s\S]*?\*\/|"[^"]*"|'[^']*'|\b\d+(?:\.\d+)?(?:px|em|rem|%|vh|vw|s|ms)?\b)/g);
    
    parts.forEach(part => {
      if (!part) return;
      
      if (part.startsWith("/*")) {
        tokens.push(h("span", { class: "ig-code-comment" }, part));
      } else if (part.includes(":")) {
        tokens.push(h("span", { class: "ig-code-property" }, part));
      } else if (part.startsWith('"') || part.startsWith("'")) {
        tokens.push(h("span", { class: "ig-code-string" }, part));
      } else if (/^\d/.test(part) && /[a-z%]+$/.test(part)) {
        tokens.push(h("span", { class: "ig-code-number" }, part));
      } else {
        tokens.push(part);
      }
    });
    
    return tokens;
  }
  
  // HTML
  if (lang === "html" || lang === "xml") {
    const tokens: Child[] = [];
    const parts = code.split(/(<\/?[\w-]+|>|"[^"]*"|'[^']*'|<!--[\s\S]*?-->|\b(?:class|id|href|src|style|type)=)/g);
    
    parts.forEach(part => {
      if (!part) return;
      
      if (part.startsWith("<!--")) {
        tokens.push(h("span", { class: "ig-code-comment" }, part));
      } else if (part.startsWith("<")) {
        tokens.push(h("span", { class: "ig-code-tag" }, part));
      } else if (part.startsWith('"') || part.startsWith("'")) {
        tokens.push(h("span", { class: "ig-code-string" }, part));
      } else if (/^(class|id|href|src|style|type)=$/.test(part)) {
        tokens.push(h("span", { class: "ig-code-attribute" }, part));
      } else {
        tokens.push(part);
      }
    });
    
    return tokens;
  }
  
  // Default: no highlighting
  return [code];
};

/**
 * Code — displays code with optional syntax highlighting, line numbers and copy button.
 *
 *   Code({ language: "ts", lineNumbers: true }, "const x = 42;")
 */
export function Code(props: CodeProps | Child = {}, ...children: Child[]): Element {
  if (isChildArg(props)) {
    children.unshift(props as Child);
    props = {} as CodeProps;
  }
  
  const {
    language = "",
    lineNumbers = false,
    copyable = false,
    title = "",
    class: cls,
    ...rest
  } = props as CodeProps;
  
  // Extract code from children
  const code = typeof children[0] === "string" 
    ? children[0] 
    : String(children[0] ?? "");
  
  const hasHeader = title || copyable;
  const showLineNumbers = Boolean(lineNumbers);
  
  const codeContent = () => {
    const lang = typeof language === "function" ? language() : language;
    const codeText = typeof code === "string" ? code : String(code);
    
    const highlighted = highlightCode(codeText, lang || "");
    
    if (!showLineNumbers) {
      return h("code", {}, highlighted);
    }
    
    // Line numbers
    const lines = codeText.split("\n");
    return h("code", { class: "ig-code-lines" }, [
      h("span", { class: "ig-code-gutter" }, 
        lines.map((_, i) => h("span", { class: "ig-code-line-number" }, String(i + 1)))
      ),
      h("span", { class: "ig-code-content" }, highlighted),
    ]);
  };
  
  const copyToClipboard = () => {
    const lang = typeof language === "function" ? language() : language;
    const codeText = typeof code === "string" ? code : String(code);
    navigator.clipboard.writeText(codeText).then(() => {
      // Could add a toast notification here
    });
  };
  
  return h(
    "div",
    { ...rest, class: mergeClass("ig-code", cls) },
    hasHeader
      ? [
          h("div", { class: "ig-code-header" }, [
            title ? h("span", { class: "ig-code-title" }, title) : h("span"),
            copyable
              ? h(
                  "button",
                  {
                    class: "ig-code-copy",
                    onclick: copyToClipboard,
                    type: "button",
                    "aria-label": "Copy code",
                  },
                  "Copy"
                )
              : h("span"),
          ]),
          h("pre", { class: "ig-code-pre" }, codeContent),
        ]
      : h("pre", { class: "ig-code-pre" }, codeContent)
  );
}