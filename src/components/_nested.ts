export interface NestedItemContext<T> {
  item: T;
  /** Dot-separated index path from the root item. */
  path: string;
  index: number;
  depth: number;
  children: T[];
  isBranch: boolean;
  /** Recursively renders this item's children with the same options. */
  renderChildren: () => Element[];
  /** Reactive `aria-expanded` attribute for a branch row. */
  expandedAttrs: (isOpen: () => boolean) => {
    "aria-expanded": () => "true" | "false";
  };
  /** Reactive panel state/inert attributes for a collapsible child panel. */
  panelAttrs: (isOpen: () => boolean) => {
    "data-state": () => "open" | "closed";
    inert: () => boolean;
  };
}

export interface NestedRenderOptions<T> {
  items: readonly T[];
  path?: string;
  depth?: number;
  childrenOf: (item: T) => readonly T[] | undefined;
  renderItem: (item: T, context: NestedItemContext<T>) => Element;
}

/**
 * Recursively maps nested data to elements, providing path, depth, children
 * and disclosure attribute helpers. Components keep their own row and panel
 * DOM and skin; this primitive only owns traversal.
 */
export function renderNested<T>(options: NestedRenderOptions<T>): Element[] {
  const { items, childrenOf, renderItem } = options;
  const parentPath = options.path ?? "";
  const depth = options.depth ?? 0;

  return items.map((item, index) => {
    const path = parentPath ? `${parentPath}.${index}` : String(index);
    const children = Array.from(childrenOf(item) ?? []);
    const context: NestedItemContext<T> = {
      item,
      path,
      index,
      depth,
      children,
      isBranch: children.length > 0,
      renderChildren: () =>
        renderNested({
          ...options,
          items: children,
          path,
          depth: depth + 1,
        }),
      expandedAttrs: (isOpen) => ({
        "aria-expanded": () => (isOpen() ? "true" : "false"),
      }),
      panelAttrs: (isOpen) => ({
        "data-state": () => (isOpen() ? "open" : "closed"),
        inert: () => !isOpen(),
      }),
    };
    return renderItem(item, context);
  });
}
