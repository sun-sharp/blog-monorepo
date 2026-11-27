import { TreeNode } from '../components/MultiLevelMultiPicker/types';
import { ApiMenuItem } from '/#/api';

/**
 * 将数组菜单组合成多层菜单
 */
export const levelMenu = (menuMap: ApiMenuItem[], parentId: string | number = '0') => {
  const menuArr: TreeNode[] = [];
  menuMap.forEach((i) => {
    const item: TreeNode = {
      key: i.name,
      label: i.title,
    };
    // 查找上级菜单
    const menuFind = menuMap.find((f) => f.menuId === i.parentId);
    if (i.parentId === parentId) {
      // 是否有子菜单，并递归处理
      const itemChildren = levelMenu(menuMap, i.menuId);
      if (itemChildren && itemChildren.length > 0) {
        // 添加子数据
        item.children = itemChildren;
      }
      menuArr.push(item);
    } else if (parentId === '0') {
      // 判断这个菜单是否没有上级
      if (!menuFind) {
        menuArr.push(item);
      }
    }
  });
  return menuArr;
};
