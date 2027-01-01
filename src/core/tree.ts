/**
 * Generic tree helpers shared by Tree, Sidebar and drag-and-drop code.
 * Keeps traversal and immutable move semantics independent of component rows.
 */

export type DropPosition = "before" | "after" | "inside";

export interface TreeMove {
  /** Dragged node id. */
  fromId: string;
  /** Drop target node id. */
  toId: string;
  /** Where to place the dragged node relative to the target. */
  position: DropPosition;
}

export interface TreeNodeLike {
  id: string;
  children?: TreeNodeLike[];
}

/** Node shape accepted by moveTreeItem (items without ids are simply unmatched). */
export interface MovableTreeNode {
  id?: string;
  children?: MovableTreeNode[];
}

export interface FlatTreeNode<T extends TreeNodeLike> {
  node: T;
  parent: T | null;
  depth: number;
  /** Node ids from the root down to and including this node. */
  path: string[];
}

/** Depth-first traversal returning each node with its parent, depth and path. */
export function flattenTree<T extends TreeNodeLike>(items: T[]): FlatTreeNode<T>[] {
  const out: FlatTreeNode<T>[] = [];
  const walk = (nodes: T[], parent: T | null, depth: number, path: string[]): void => {
    for (const node of nodes) {
      const nodePath = [...path, node.id];
      out.push({ node, parent, depth, path: nodePath });
      if (node.children?.length) walk(node.children as T[], node, depth + 1, nodePath);
    }
  };
  walk(items, null, 0, []);
  return out;
}

/** Finds a node by id anywhere in the tree. */
export function findTreeNode<T extends TreeNodeLike>(items: T[], id: string): T | null {
  for (const node of items) {
    if (node.id === id) return node;
    if (node.children?.length) {
      const found = findTreeNode(node.children as T[], id);
      if (found) return found;
    }
  }
  return null;
}

/** Returns the ancestor chain from the root down to the node, or `[]`. */
export function findTreePath<T extends TreeNodeLike>(items: T[], id: string): T[] {
  for (const node of items) {
    if (node.id === id) return [node];
    if (node.children?.length) {
      const path = findTreePath(node.children as T[], id);
      if (path.length) return [node, ...path];
    }
  }
  return [];
}

/** True when `maybeDescendantId` is a child (at any depth) of `parentId`. */
export function isDescendantId<T extends TreeNodeLike>(
  items: T[],
  parentId: string,
  maybeDescendantId: string,
): boolean {
  const parent = findTreeNode(items, parentId);
  if (!parent) return false;
  const contains = (node: TreeNodeLike): boolean =>
    node.id === maybeDescendantId || (node.children ?? []).some(contains);
  return (parent.children ?? []).some(contains);
}

const cloneTreeNodes = <T extends MovableTreeNode>(nodes: T[]): T[] =>
  nodes.map((n) => ({ ...n, children: n.children ? cloneTreeNodes(n.children as T[]) : undefined }));

const removeTreeNode = <T extends MovableTreeNode>(nodes: T[], id: string): T | null => {
  for (let i = 0; i < nodes.length; i++) {
    if (nodes[i]!.id === id) return nodes.splice(i, 1)[0] ?? null;
    const kids = nodes[i]!.children as T[] | undefined;
    if (kids?.length) {
      const found = removeTreeNode(kids, id);
      if (found) return found;
    }
  }
  return null;
};

const insertTreeNode = <T extends MovableTreeNode>(
  nodes: T[],
  toId: string,
  pos: DropPosition,
  node: T,
): boolean => {
  for (let i = 0; i < nodes.length; i++) {
    if (nodes[i]!.id === toId) {
      if (pos === "inside") {
        const kids = ((nodes[i]!.children as T[] | undefined) ?? []).slice();
        kids.push(node);
        (nodes[i] as T).children = kids as T[];
      } else {
        nodes.splice(pos === "before" ? i : i + 1, 0, node);
      }
      return true;
    }
    const kids = nodes[i]!.children as T[] | undefined;
    if (kids?.length && insertTreeNode(kids, toId, pos, node)) return true;
  }
  return false;
};

/** Apply a TreeMove to a nested tree. Returns a new tree (original untouched). */
export function moveTreeItem<T extends MovableTreeNode>(items: T[], move: TreeMove): T[] {
  if (move.fromId === move.toId) return items;
  const next = cloneTreeNodes(items);
  const node = removeTreeNode(next, move.fromId);
  if (!node) return items;
  if (!insertTreeNode(next, move.toId, move.position, node)) return items;
  return next;
}
