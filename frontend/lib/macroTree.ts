import { Macro } from "@/lib/api";

export type MacroTreeNode = {
  segment: string;
  path: string[];
  children: Map<string, MacroTreeNode>;
  macros: Macro[];
  count: number;
};

function makeNode(segment: string, path: string[]): MacroTreeNode {
  return { segment, path, children: new Map(), macros: [], count: 0 };
}

export type ApiMacroFolderTree = {
  id: number | null;
  name: string;
  count: number;
  children: ApiMacroFolderTree[];
  macros: Macro[];
};

export function treeNodeFromApi(node: ApiMacroFolderTree, path: string[] = []): MacroTreeNode {
  const out = makeNode(node.name, path);
  out.count = node.count;
  out.macros = node.macros;
  for (const child of node.children) {
    out.children.set(child.name, treeNodeFromApi(child, [...path, child.name]));
  }
  return out;
}

export function buildMacroTree(macros: Macro[]): MacroTreeNode {
  const root = makeNode("", []);
  for (const macro of macros) {
    const segments = macro.title
      .split("::")
      .map((s) => s.trim())
      .filter(Boolean);
    if (segments.length === 0) segments.push(macro.title.trim() || "(sem título)");

    let node = root;
    node.count += 1;
    const path: string[] = [];
    for (let i = 0; i < segments.length - 1; i++) {
      const seg = segments[i];
      path.push(seg);
      if (!node.children.has(seg)) node.children.set(seg, makeNode(seg, [...path]));
      node = node.children.get(seg)!;
      node.count += 1;
    }
    node.macros.push(macro);
  }
  return root;
}
