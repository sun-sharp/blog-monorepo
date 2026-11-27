/** 树节点（2 级、3 级、N 级通用） */
export interface TreeNode {
  key: string | number;
  label: string;
  /** 子级；有 children 视为目录节点（中间节点），无 children 视为叶子 */
  children?: TreeNode[];
  /** 禁用节点：不可点击、不可勾选、不参与父子联动 */
  disabled?: boolean;
}

/** 已选中的节点 id 集合（可能包含目录节点和叶子节点的 id） */
export type SelectedIds = Array<string | number>;
