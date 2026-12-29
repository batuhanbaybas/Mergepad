import type { ChangedFile } from "./changedFile";

export type TreeNode =
  | { type: "folder"; name: string; path: string; children: TreeNode[] }
  | { type: "file"; name: string; index: number };

interface Folder {
  folders: Map<string, Folder>;
  files: { name: string; index: number }[];
}

const emptyFolder = (): Folder => ({ folders: new Map(), files: [] });
const byName = (a: { name: string }, b: { name: string }) =>
  a.name.localeCompare(b.name);

function toNodes(folder: Folder, parent: string): TreeNode[] {
  const folders = [...folder.folders].map(([first, child]): TreeNode => {
    // "src" holding only "app" reads better as one row: "src/app".
    let name = first;
    let current = child;
    while (current.files.length === 0 && current.folders.size === 1) {
      const [[next, only]] = [...current.folders];
      name = `${name}/${next}`;
      current = only;
    }
    const path = parent ? `${parent}/${name}` : name;
    return { type: "folder", name, path, children: toNodes(current, path) };
  });
  const files = folder.files.map((f): TreeNode => ({ type: "file", ...f }));
  return [...folders.sort(byName), ...files.sort(byName)];
}

/** Folders first; `index` points back into `files`, filtered or not. */
export function buildTree(files: ChangedFile[], filter = ""): TreeNode[] {
  const query = filter.trim().toLowerCase();
  const root = emptyFolder();
  files.forEach((file, index) => {
    if (!file.path.toLowerCase().includes(query)) return;
    const parts = file.path.split("/");
    const name = parts.pop() ?? file.path;
    let folder = root;
    for (const part of parts) {
      let next = folder.folders.get(part);
      if (!next) folder.folders.set(part, (next = emptyFolder()));
      folder = next;
    }
    folder.files.push({ name, index });
  });
  return toNodes(root, "");
}

/** File indexes in the order the tree shows them. */
export function treeOrder(nodes: TreeNode[]): number[] {
  return nodes.flatMap((node) =>
    node.type === "file" ? [node.index] : treeOrder(node.children),
  );
}
